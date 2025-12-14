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

    const { query, page = 1, limit = 10 } = await request.json();

    if (!query || !query.trim()) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      );
    }

    const db = await getDb();
    // const collection = db.collection('sample_articles');
    const collection = db.collection('pubmed_articles');

    const pageNumber = parseInt(page, 10) || 1;
    const pageSize = parseInt(limit, 10) || 10;
    const skip = (pageNumber - 1) * pageSize;

    // Build search query
    const searchQuery = {
      $or: [
        { title: { $regex: query, $options: 'i' } },
        { abstract: { $regex: query, $options: 'i' } },
        { authors: { $regex: query, $options: 'i' } },
        { journal: { $regex: query, $options: 'i' } },
      ],
    };

    // Get total count for pagination
    const totalCount = await collection.countDocuments(searchQuery);

    // Perform paginated search
    const searchResults = await collection
      .find(searchQuery)
      .skip(skip)
      .limit(pageSize)
      .toArray();

    const totalPages = Math.ceil(totalCount / pageSize);

    return NextResponse.json({ 
      results: searchResults,
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total: totalCount,
        totalPages: totalPages,
      }
    });
  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

