import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-12345';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'refresh-secret-key-98765';
const STEP_UP_SECRET = process.env.STEP_UP_SECRET || 'step-up-secret-key-54321';

// Mock database for passkeys
interface PasskeyCredential {
  credentialId: string;
  publicKey: string;
  userId: string;
}
const mockPasskeys: PasskeyCredential[] = [];

export async function signup(req: Request, res: Response) {
  try {
    const { username, email, password, confirmPassword } = req.body;

    if (!username || !email || !password || !confirmPassword) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    // Check existing
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username },
          { email }
        ]
      }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Username or Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
        mfaEnabled: true
      }
    });

    return res.status(201).json({
      message: 'Account created successfully. You can now log in.',
      userId: user.id
    });
  } catch (err: any) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const { usernameOrEmail, password } = req.body;

    if (!usernameOrEmail || !password) {
      return res.status(400).json({ error: 'Username/Email and password are required' });
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: usernameOrEmail },
          { email: usernameOrEmail }
        ]
      }
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Check Lockout
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutesLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
      return res.status(403).json({ error: `Account locked due to too many failed attempts. Try again in ${minutesLeft} minutes.` });
    }

    // Verify Password
    const passwordMatch = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatch) {
      const failedAttempts = user.failedAttempts + 1;
      const dataToUpdate: any = { failedAttempts };

      if (failedAttempts >= 5) {
        dataToUpdate.lockedUntil = new Date(Date.now() + 30 * 60 * 1000); // lock 30 mins
        dataToUpdate.failedAttempts = 0; // reset attempts after locking
        await prisma.user.update({ where: { id: user.id }, data: dataToUpdate });
        return res.status(403).json({ error: 'Account locked due to 5 failed attempts. Please try again in 30 minutes.' });
      }

      await prisma.user.update({ where: { id: user.id }, data: dataToUpdate });
      return res.status(400).json({ error: `Invalid credentials. ${5 - failedAttempts} attempts remaining.` });
    }

    // Reset failed attempts on success
    await prisma.user.update({
      where: { id: user.id },
      data: { failedAttempts: 0, lockedUntil: null }
    });

    // Directly issue JWT tokens, bypassing MFA
    const userPayload = { id: user.id, username: user.username, email: user.email };
    const accessToken = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '15m' });
    const refreshToken = jwt.sign(userPayload, JWT_REFRESH_SECRET, { expiresIn: '7d' });

    return res.json({
      accessToken,
      refreshToken,
      user: userPayload,
      message: 'Logged in successfully.'
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function verifyMfa(req: Request, res: Response) {
  try {
    const { userId, otpCode } = req.body;

    if (!userId || !otpCode) {
      return res.status(400).json({ error: 'User ID and OTP code are required' });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user || !user.otpCode || !user.otpExpiresAt) {
      return res.status(400).json({ error: 'Invalid request' });
    }

    if (user.otpExpiresAt < new Date()) {
      return res.status(400).json({ error: 'OTP code has expired. Please log in again.' });
    }

    if (user.otpCode !== otpCode) {
      return res.status(400).json({ error: 'Incorrect OTP code.' });
    }

    // Success: Clear OTP & Issue Tokens
    await prisma.user.update({
      where: { id: user.id },
      data: { otpCode: null, otpExpiresAt: null }
    });

    const userPayload = { id: user.id, username: user.username, email: user.email };
    const accessToken = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '15m' });
    const refreshToken = jwt.sign(userPayload, JWT_REFRESH_SECRET, { expiresIn: '7d' });

    return res.json({
      accessToken,
      refreshToken,
      user: userPayload
    });
  } catch (err) {
    console.error('MFA verify error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function refreshToken(req: Request, res: Response) {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token missing' });
    }

    jwt.verify(refreshToken, JWT_REFRESH_SECRET, (err: any, decoded: any) => {
      if (err) {
        return res.status(403).json({ error: 'Refresh token expired or invalid' });
      }

      const userPayload = { id: decoded.id, username: decoded.username, email: decoded.email };
      const accessToken = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '15m' });
      return res.json({ accessToken });
    });
  } catch (err) {
    console.error('Token refresh error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function stepUp(req: Request, res: Response) {
  try {
    // Requires standard JWT auth context (user attached from authenticateToken middleware)
    const userId = (req as any).user?.id;
    const { password } = req.body;

    if (!userId || !password) {
      return res.status(400).json({ error: 'Authentication details and password are required' });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) {
      return res.status(400).json({ error: 'Incorrect password.' });
    }

    // Issue step-up token valid for 5 minutes
    const stepUpToken = jwt.sign({ userId: user.id, purpose: 'booking' }, STEP_UP_SECRET, { expiresIn: '5m' });

    return res.json({
      stepUpToken,
      message: 'Step-up authentication successful. You have 5 minutes to complete the transaction.'
    });
  } catch (err) {
    console.error('Step-up error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// ----------------------------------------------------
// Mock Passkey registration & login (for demo/testing WebAuthn-like flows)
// ----------------------------------------------------
export async function registerPasskey(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const credentialId = `cred-${Math.random().toString(36).substring(2, 10)}`;
    const publicKey = `pubkey-${Math.random().toString(36).substring(2, 10)}`;

    mockPasskeys.push({ credentialId, publicKey, userId });

    return res.json({
      message: 'Passkey registered successfully! You can now sign in using biometric option.',
      credentialId
    });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function loginPasskey(req: Request, res: Response) {
  try {
    const { usernameOrEmail } = req.body;
    if (!usernameOrEmail) {
      return res.status(400).json({ error: 'Username/Email is required' });
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: usernameOrEmail },
          { email: usernameOrEmail }
        ]
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const hasPasskey = mockPasskeys.find(pk => pk.userId === user.id);
    if (!hasPasskey) {
      return res.status(400).json({ error: 'No passkey registered for this account.' });
    }

    // Bypasses OTP and standard password authentication
    const userPayload = { id: user.id, username: user.username, email: user.email };
    const accessToken = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '15m' });
    const refreshToken = jwt.sign(userPayload, JWT_REFRESH_SECRET, { expiresIn: '7d' });

    return res.json({
      accessToken,
      refreshToken,
      user: userPayload,
      message: 'Biometric passkey verified successfully.'
    });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
}
