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

    const { searchParams } = new URL(request.url);
    const collectionName = searchParams.get('collection');

    // Build query
    const query = { userId: decoded.email };
    if (collectionName) {
      // Filter by category in the categories array
      query.categories = collectionName;
    }

    // Get all saved articles for this user (optionally filtered by collection)
    const savedArticles = await collection
      .find(query)
      .sort({ savedAt: -1 })
      .toArray();

    // Transform articles
    // Always return one entry per article with all its categories
    const articles = savedArticles.map((item) => ({
      ...item.article,
      categories: item.categories || [],
      savedAt: item.savedAt,
    }));

    // If filtering by collection, filter the articles array
    let filteredArticles = articles;
    if (collectionName) {
      filteredArticles = articles.filter((article) =>
        article.categories.includes(collectionName)
      );
    }

    return NextResponse.json({ articles: filteredArticles });
  } catch (error) {
    console.error('Get saved articles error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

