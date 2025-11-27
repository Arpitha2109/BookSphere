import { Hono } from 'npm:hono';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';

const app = new Hono();

app.use('*', cors());
app.use('*', logger(console.log));

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

// Sign up route
app.post('/make-server-e5cfeede/signup', async (c) => {
  try {
    const { email, password, name } = await c.req.json();

    if (!email || !password || !name) {
      return c.json({ error: 'Email, password, and name are required' }, 400);
    }

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true,
    });

    if (error) {
      console.log(`Error creating user during signup: ${error.message}`);
      return c.json({ error: error.message }, 400);
    }

    return c.json({ user: data.user });
  } catch (error) {
    console.log(`Error in signup route: ${error}`);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Get all books for the authenticated user
app.get('/make-server-e5cfeede/books', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized - No token provided' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);

    if (error || !user?.id) {
      console.log(`Authorization error while fetching books: ${error?.message}`);
      return c.json({ error: 'Unauthorized' }, 401);
    }

    // Get all books for this user
    const books = await kv.getByPrefix(`user:${user.id}:book:`);
    
    return c.json({ books: books || [] });
  } catch (error) {
    console.log(`Error fetching books: ${error}`);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Add a new book
app.post('/make-server-e5cfeede/books', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized - No token provided' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);

    if (error || !user?.id) {
      console.log(`Authorization error while adding book: ${error?.message}`);
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { title, author, year, coverColor } = await c.req.json();

    if (!title || !author) {
      return c.json({ error: 'Title and author are required' }, 400);
    }

    const bookId = crypto.randomUUID();
    const book = {
      id: bookId,
      title,
      author,
      year: year || '',
      coverColor: coverColor || '#3b82f6',
      createdAt: new Date().toISOString(),
    };

    await kv.set(`user:${user.id}:book:${bookId}`, book);

    return c.json({ book });
  } catch (error) {
    console.log(`Error adding book: ${error}`);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Delete a book
app.delete('/make-server-e5cfeede/books/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized - No token provided' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);

    if (error || !user?.id) {
      console.log(`Authorization error while deleting book: ${error?.message}`);
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const bookId = c.req.param('id');
    await kv.del(`user:${user.id}:book:${bookId}`);

    return c.json({ success: true });
  } catch (error) {
    console.log(`Error deleting book: ${error}`);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Search books using Google Books API
app.get('/make-server-e5cfeede/search-books', async (c) => {
  try {
    const query = c.req.query('query');
    
    if (!query) {
      return c.json({ error: 'Query parameter is required' }, 400);
    }

    const googleBooksUrl = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=20`;
    
    const response = await fetch(googleBooksUrl);
    
    if (!response.ok) {
      console.log(`Google Books API error: ${response.statusText}`);
      return c.json({ error: 'Failed to search books' }, response.status);
    }

    const data = await response.json();
    
    // Transform the Google Books data to a simpler format
    const books = (data.items || []).map((item: any) => ({
      googleId: item.id,
      title: item.volumeInfo?.title || 'Unknown Title',
      author: item.volumeInfo?.authors?.join(', ') || 'Unknown Author',
      year: item.volumeInfo?.publishedDate?.substring(0, 4) || '',
      description: item.volumeInfo?.description || '',
      thumbnail: item.volumeInfo?.imageLinks?.thumbnail || '',
      categories: item.volumeInfo?.categories || [],
    }));

    return c.json({ books });
  } catch (error) {
    console.log(`Error searching books: ${error}`);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

Deno.serve(app.fetch);