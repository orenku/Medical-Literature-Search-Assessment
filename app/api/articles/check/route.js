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

    const { pmids } = await request.json();

    if (!pmids || !Array.isArray(pmids)) {
      return NextResponse.json(
        { error: 'Array of pmids is required' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const collection = db.collection('saved_articles');

    // Check which articles are saved for this user and their collections
    const savedArticles = await collection
      .find({
        userId: decoded.email,
        'article.pmid': { $in: pmids },
      })
      .toArray();

    const savedPmids = new Set();
    const pmidToCollections = {};
    
    // Create a map of pmid to collection names from the categories array
    savedArticles.forEach((item) => {
      const pmid = item.article.pmid;
      savedPmids.add(pmid);
      
      if (!pmidToCollections[pmid]) {
        pmidToCollections[pmid] = [];
      }
      
      // Add all categories from the array
      if (item.categories && Array.isArray(item.categories)) {
        item.categories.forEach((category) => {
          if (!pmidToCollections[pmid].includes(category)) {
            pmidToCollections[pmid].push(category);
          }
        });
      }
    });

    return NextResponse.json({ 
      savedPmids: Array.from(savedPmids), 
      pmidToCollections 
    });
  } catch (error) {
    console.error('Check saved articles error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

