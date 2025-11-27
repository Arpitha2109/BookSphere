import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { BookOpen, Plus, Trash2, LogOut, Loader2, Search } from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';

const coverColors = [
  '#3b82f6', // blue
  '#ef4444', // red
  '#10b981', // green
  '#f59e0b', // amber
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#14b8a6', // teal
  '#f97316', // orange
];

export function Profile({ accessToken, userName, onLogout }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [year, setYear] = useState('');
  const [selectedColor, setSelectedColor] = useState(coverColors[0]);
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const fetchBooks = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-e5cfeede/books`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.log(`Error fetching books: ${data.error}`);
        setLoading(false);
        return;
      }

      setBooks(data.books);
      setLoading(false);
    } catch (err) {
      console.log(`Error during fetch books: ${err}`);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const handleAddBook = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-e5cfeede/books`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            title,
            author,
            year,
            coverColor: selectedColor,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.log(`Error adding book: ${data.error}`);
        setSubmitting(false);
        return;
      }

      setBooks([...books, data.book]);
      setTitle('');
      setAuthor('');
      setYear('');
      setSelectedColor(coverColors[0]);
      setAddDialogOpen(false);
      setSubmitting(false);
    } catch (err) {
      console.log(`Error during add book: ${err}`);
      setSubmitting(false);
    }
  };

  const handleDeleteBook = async (bookId) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-e5cfeede/books/${bookId}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.log(`Error deleting book: ${data.error}`);
        return;
      }

      setBooks(books.filter(book => book.id !== bookId));
    } catch (err) {
      console.log(`Error during delete book: ${err}`);
    }
  };

  const handleSearchBooks = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearching(true);
    setSearchResults([]);

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-e5cfeede/search-books?query=${encodeURIComponent(searchQuery)}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.log(`Error searching books: ${data.error}`);
        setSearching(false);
        return;
      }

      setSearchResults(data.books);
      setSearching(false);
    } catch (err) {
      console.log(`Error during search books: ${err}`);
      setSearching(false);
    }
  };

  const handleAddFromSearch = async (googleBook) => {
    setSubmitting(true);

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-e5cfeede/books`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            title: googleBook.title,
            author: googleBook.author,
            year: googleBook.year,
            coverColor: coverColors[Math.floor(Math.random() * coverColors.length)],
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.log(`Error adding book from search: ${data.error}`);
        setSubmitting(false);
        return;
      }

      setBooks([...books, data.book]);
      setSubmitting(false);
    } catch (err) {
      console.log(`Error during add book from search: ${err}`);
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <BookOpen className="size-6 text-white" />
            </div>
            <div>
              <h1>BookSphere</h1>
              <p className="text-sm text-gray-600">Welcome, {userName}</p>
            </div>
          </div>
          <Button variant="outline" onClick={onLogout} size="sm">
            <LogOut className="mr-2 size-4" />
            Sign Out
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h2>Your Books</h2>
            <p className="text-gray-600">
              {books.length} {books.length === 1 ? 'book' : 'books'} in your collection
            </p>
          </div>
          <div className="flex gap-2">
            <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 size-4" />
                  Add Book
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Add a New Book</DialogTitle>
                  <DialogDescription>
                    Add a book to your collection
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddBook} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Book Title</Label>
                    <Input
                      id="title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="The Great Gatsby"
                      required
                      disabled={submitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="author">Author</Label>
                    <Input
                      id="author"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="F. Scott Fitzgerald"
                      required
                      disabled={submitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="year">Year (optional)</Label>
                    <Input
                      id="year"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      placeholder="1925"
                      disabled={submitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Cover Color</Label>
                    <div className="flex gap-2 flex-wrap">
                      {coverColors.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setSelectedColor(color)}
                          className="size-10 rounded-md border-2 transition-all hover:scale-110"
                          style={{
                            backgroundColor: color,
                            borderColor: selectedColor === color ? '#000' : 'transparent',
                          }}
                          disabled={submitting}
                        />
                      ))}
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Adding...
                      </>
                    ) : (
                      'Add Book'
                    )}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={searchDialogOpen} onOpenChange={setSearchDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Search className="mr-2 size-4" />
                  Search Books
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
                <DialogHeader>
                  <DialogTitle>Search for Books</DialogTitle>
                  <DialogDescription>
                    Search Google Books and add to your collection
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSearchBooks} className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      id="searchQuery"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by title, author, or ISBN..."
                      required
                      disabled={searching}
                    />
                    <Button type="submit" disabled={searching}>
                      {searching ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Search className="size-4" />
                      )}
                    </Button>
                  </div>
                </form>
                {searchResults.length > 0 && (
                  <div className="mt-4 overflow-y-auto flex-1">
                    <p className="text-sm text-gray-600 mb-3">
                      Found {searchResults.length} results
                    </p>
                    <div className="space-y-3">
                      {searchResults.map((book) => (
                        <Card key={book.googleId} className="overflow-hidden">
                          <div className="flex gap-4 p-4">
                            <div className="w-20 h-28 rounded flex-shrink-0 bg-gray-200 flex items-center justify-center overflow-hidden">
                              {book.thumbnail ? (
                                <img
                                  src={book.thumbnail}
                                  alt={book.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <BookOpen className="size-8 text-gray-400" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="line-clamp-1">{book.title}</h4>
                              <p className="text-sm text-gray-600 line-clamp-1">{book.author}</p>
                              {book.year && <p className="text-xs text-gray-500">{book.year}</p>}
                              {book.description && (
                                <p className="text-xs text-gray-500 line-clamp-2 mt-1">
                                  {book.description}
                                </p>
                              )}
                              <Button
                                size="sm"
                                className="mt-2"
                                onClick={() => handleAddFromSearch(book)}
                                disabled={submitting}
                              >
                                {submitting ? (
                                  <Loader2 className="mr-2 size-3 animate-spin" />
                                ) : (
                                  <Plus className="mr-2 size-3" />
                                )}
                                Add to Collection
                              </Button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
                {!searching && searchResults.length === 0 && searchQuery && (
                  <div className="text-center py-8 text-gray-500">
                    <p>No results found. Try a different search term.</p>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="size-8 animate-spin text-blue-600" />
          </div>
        ) : books.length === 0 ? (
          <Card className="py-12">
            <CardContent className="text-center">
              <BookOpen className="size-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-gray-900 mb-2">No books yet</h3>
              <p className="text-gray-600 mb-6">
                Start building your collection by adding your first book
              </p>
              <Button onClick={() => setAddDialogOpen(true)}>
                <Plus className="mr-2 size-4" />
                Add Your First Book
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {books.map((book) => (
              <Card key={book.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div
                  className="h-48 flex items-end p-4"
                  style={{ backgroundColor: book.coverColor }}
                >
                  <div className="text-white">
                    <h3 className="line-clamp-2 text-white">{book.title}</h3>
                  </div>
                </div>
                <CardContent className="p-4">
                  <p className="text-gray-600 mb-1">{book.author}</p>
                  {book.year && <p className="text-sm text-gray-500 mb-3">{book.year}</p>}
                  <Button
                    variant="destructive"
                    size="sm"
                    className="w-full"
                    onClick={() => handleDeleteBook(book.id)}
                  >
                    <Trash2 className="mr-2 size-4" />
                    Remove
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}