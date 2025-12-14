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

export async function POST(request) {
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

    const { article, collectionName } = await request.json();

    if (!article || !article.pmid) {
      return NextResponse.json(
        { error: 'Article is required' },
        { status: 400 }
      );
    }

    const trimmedCollectionName = collectionName ? collectionName.trim() : '';
    if (!trimmedCollectionName) {
      return NextResponse.json(
        { error: 'Collection name is required' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const collection = db.collection('saved_articles');

    // Check if article already exists for this user
    const existing = await collection.findOne({
      userId: decoded.email,
      'article.pmid': article.pmid,
    });

    if (existing) {
      // Article exists, check if category is already in the array
      if (existing.categories && existing.categories.includes(trimmedCollectionName)) {
        return NextResponse.json(
          { error: 'Article already saved in this collection' },
          { status: 400 }
        );
      }

      // Add category to the array
      await collection.updateOne(
        {
          userId: decoded.email,
          'article.pmid': article.pmid,
        },
        {
          $addToSet: { categories: trimmedCollectionName },
          $set: { updatedAt: new Date() },
        }
      );
    } else {
      // Create new document with article and categories array
      await collection.insertOne({
        userId: decoded.email,
        article: article,
        categories: [trimmedCollectionName],
        savedAt: new Date(),
        updatedAt: new Date(),
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Save article error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

