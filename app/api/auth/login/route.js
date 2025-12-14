import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import jwt from 'jsonwebtoken';

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // For demo purposes, we'll accept any email/password and create a session
    // In production, you'd check against a users collection:
    // const db = await getDb();
    // const user = await db.collection('users').findOne({ email });
    // if (!user || !await bcrypt.compare(password, user.password)) {
    //   return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    // }

    const token = jwt.sign(
      { email, userId: email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    return NextResponse.json({ token, email });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

