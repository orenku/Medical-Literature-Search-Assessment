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

export async function DELETE(request) {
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

    const { searchParams } = new URL(request.url);
    const pmid = searchParams.get('pmid');
    const collectionName = searchParams.get('collection');

    if (!pmid) {
      return NextResponse.json(
        { error: 'Article ID (pmid) is required' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const collection = db.collection('saved_articles');

    // Find the article document for this user
    const existing = await collection.findOne({
      userId: decoded.email,
      'article.pmid': pmid,
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Article not found' },
        { status: 404 }
      );
    }

    if (collectionName) {
      // Remove specific category from the array
      const result = await collection.updateOne(
        {
          userId: decoded.email,
          'article.pmid': pmid,
        },
        {
          $pull: { categories: collectionName },
          $set: { updatedAt: new Date() },
        }
      );

      // If no categories left, delete the document
      const updated = await collection.findOne({
        userId: decoded.email,
        'article.pmid': pmid,
      });

      if (updated && (!updated.categories || updated.categories.length === 0)) {
        await collection.deleteOne({
          userId: decoded.email,
          'article.pmid': pmid,
        });
      }

      if (result.matchedCount === 0) {
        return NextResponse.json(
          { error: 'Article not found' },
          { status: 404 }
        );
      }
    } else {
      // Remove article completely (delete document)
      const result = await collection.deleteOne({
        userId: decoded.email,
        'article.pmid': pmid,
      });

      if (result.deletedCount === 0) {
        return NextResponse.json(
          { error: 'Article not found' },
          { status: 404 }
        );
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Remove article error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

