import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import jwt from 'jsonwebtoken';

function verifyToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
  } catch (error) {
    return null;
  }
}

export async function GET(request) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    const db = await getDb();
    const collection = db.collection('saved_articles');

    // Get all saved articles for this user
    const savedArticles = await collection
      .find({ userId: decoded.email })
      .toArray();

    // Extract all unique categories from the categories arrays
    const categoriesSet = new Set();
    savedArticles.forEach((item) => {
      if (item.categories && Array.isArray(item.categories)) {
        item.categories.forEach((category) => {
          categoriesSet.add(category);
        });
      }
    });

    // Convert to array and remove "My Articles" if it exists
    const collectionsList = Array.from(categoriesSet).filter(col => col !== 'My Articles');

    return NextResponse.json({ collections: collectionsList });
  } catch (error) {
    console.error('Get collections error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

