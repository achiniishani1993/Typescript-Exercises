
import { useEffect, useState } from "react";
import type { SyntheticEvent } from "react";
import axios from "axios";
import { z } from "zod";
import { bookFormSchema } from "./schemas";

type Book = {
  id: number;
  title: string;
  genre: string;
  published_year: number;
  author_id: number;
  Author?: {
    name: string;
  };
};

type Author = {
  id: number;
  name: string;
};

type BookErrors = {
  title?: string;
  genre?: string;
  published_year?: string;
  author_id?: string;
};

function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);

  // Add book form state
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("");
  const [publishedYear, setPublishedYear] = useState("");
  const [authorId, setAuthorId] = useState("");
  const [errors, setErrors] = useState<BookErrors>({});

  // Edit book form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({
    title: "",
    genre: "",
    published_year: "",
    author_id: "",
  });
  const [editErrors, setEditErrors] = useState<BookErrors>({});

  // Fetch books
  const fetchBooks = async () => {
    try {
      const response = await axios.get(
        "http://localhost:3000/books"
      );

      setBooks(response.data.data);
    } catch (error) {
      console.error("Error fetching books:", error);
    }
  };

  // Fetch authors
  const fetchAuthors = async () => {
    try {
      const response = await axios.get(
        "http://localhost:3000/authors"
      );

      setAuthors(response.data);
    } catch (error) {
      console.error("Error fetching authors:", error);
    }
  };

  // Load books and authors when the page opens
  useEffect(() => {
    fetchBooks();
    fetchAuthors();
  }, []);

  // Add a book
  const handleSubmit = async (
    event: SyntheticEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setErrors({});

    const result = bookFormSchema.safeParse({
      title,
      genre,
      published_year: publishedYear,
      author_id: authorId,
    });

    if (!result.success) {
      const fieldErrors = z.flattenError(result.error).fieldErrors;

      setErrors({
        title: fieldErrors.title?.[0],
        genre: fieldErrors.genre?.[0],
        published_year: fieldErrors.published_year?.[0],
        author_id: fieldErrors.author_id?.[0],
      });

      return;
    }

    try {
      await axios.post(
        "http://localhost:3000/books",
        result.data
      );

      await fetchBooks();

      setTitle("");
      setGenre("");
      setPublishedYear("");
      setAuthorId("");
      setErrors({});
    } catch (error) {
      console.error("Error creating book:", error);
      alert("Could not create the book.");
    }
  };

  // Delete a book
  const handleDelete = async (id: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this book?"
    );

    if (!confirmed) {
      return;
    }

    try {
      await axios.delete(
        `http://localhost:3000/books/${id}`
      );

      setBooks((previousBooks) =>
        previousBooks.filter((book) => book.id !== id)
      );
    } catch (error) {
      console.error("Error deleting book:", error);
      alert("Could not delete the book. It may have an active loan.");
    }
  };

  // Start editing a book
  const handleEditClick = (book: Book) => {
    setEditingId(book.id);

    setEditForm({
      title: book.title,
      genre: book.genre,
      published_year: String(book.published_year),
      author_id: String(book.author_id),
    });

    setEditErrors({});
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setEditingId(null);

    setEditForm({
      title: "",
      genre: "",
      published_year: "",
      author_id: "",
    });

    setEditErrors({});
  };

  // Save edited book using PUT
  const handleSaveEdit = async (id: number) => {
    setEditErrors({});

    const result = bookFormSchema.safeParse({
      title: editForm.title,
      genre: editForm.genre,
      published_year: editForm.published_year,
      author_id: editForm.author_id,
    });

    if (!result.success) {
      const fieldErrors = z.flattenError(result.error).fieldErrors;

      setEditErrors({
        title: fieldErrors.title?.[0],
        genre: fieldErrors.genre?.[0],
        published_year: fieldErrors.published_year?.[0],
        author_id: fieldErrors.author_id?.[0],
      });

      return;
    }

    try {
      await axios.put(
        `http://localhost:3000/books/${id}`,
        result.data
      );

      // Refresh books to get the updated author information
      await fetchBooks();

      handleCancelEdit();
    } catch (error) {
      console.error("Error updating book:", error);
      alert("Could not update the book.");
    }
  };

  return (
    <div>
      <h1>Library</h1>

      {/* Add book form */}
      <section>
        <h2>Add a book</h2>

        <form onSubmit={handleSubmit}>
          <div>
            <label htmlFor="title">Title:</label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
            {errors.title && <p>{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="genre">Genre:</label>
            <input
              id="genre"
              type="text"
              value={genre}
              onChange={(event) => setGenre(event.target.value)}
            />
            {errors.genre && <p>{errors.genre}</p>}
          </div>

          <div>
            <label htmlFor="publishedYear">Published year:</label>
            <input
              id="publishedYear"
              type="number"
              value={publishedYear}
              onChange={(event) =>
                setPublishedYear(event.target.value)
              }
            />
            {errors.published_year && (
              <p>{errors.published_year}</p>
            )}
          </div>

          <div>
            <label htmlFor="authorId">Author:</label>
            <select
              id="authorId"
              value={authorId}
              onChange={(event) => setAuthorId(event.target.value)}
            >
              <option value="">Choose an author</option>

              {authors.map((author) => (
                <option key={author.id} value={author.id}>
                  {author.name}
                </option>
              ))}
            </select>

            {errors.author_id && <p>{errors.author_id}</p>}
          </div>

          <button type="submit">Add book</button>
        </form>
      </section>

      {/* Books list */}
      <section>
        <h2>Books</h2>

        <p>{books.length} books in the library</p>

        <ul>
          {books.map((book) => (
            <li key={book.id}>
              {editingId === book.id ? (
                // Edit form
                <div>
                  <h3>Edit book</h3>

                  <div>
                    <label htmlFor={`edit-title-${book.id}`}>
                      Title:
                    </label>
                    <input
                      id={`edit-title-${book.id}`}
                      type="text"
                      value={editForm.title}
                      onChange={(event) =>
                        setEditForm((previous) => ({
                          ...previous,
                          title: event.target.value,
                        }))
                      }
                    />
                    {editErrors.title && (
                      <p>{editErrors.title}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor={`edit-genre-${book.id}`}>
                      Genre:
                    </label>
                    <input
                      id={`edit-genre-${book.id}`}
                      type="text"
                      value={editForm.genre}
                      onChange={(event) =>
                        setEditForm((previous) => ({
                          ...previous,
                          genre: event.target.value,
                        }))
                      }
                    />
                    {editErrors.genre && (
                      <p>{editErrors.genre}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor={`edit-year-${book.id}`}>
                      Published year:
                    </label>
                    <input
                      id={`edit-year-${book.id}`}
                      type="number"
                      value={editForm.published_year}
                      onChange={(event) =>
                        setEditForm((previous) => ({
                          ...previous,
                          published_year: event.target.value,
                        }))
                      }
                    />
                    {editErrors.published_year && (
                      <p>{editErrors.published_year}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor={`edit-author-${book.id}`}>
                      Author:
                    </label>
                    <select
                      id={`edit-author-${book.id}`}
                      value={editForm.author_id}
                      onChange={(event) =>
                        setEditForm((previous) => ({
                          ...previous,
                          author_id: event.target.value,
                        }))
                      }
                    >
                      <option value="">Choose an author</option>

                      {authors.map((author) => (
                        <option
                          key={author.id}
                          value={author.id}
                        >
                          {author.name}
                        </option>
                      ))}
                    </select>

                    {editErrors.author_id && (
                      <p>{editErrors.author_id}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSaveEdit(book.id)}
                  >
                    Save
                  </button>

                  <button
                    type="button"
                    onClick={handleCancelEdit}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                // Normal book display
                <div>
                  <span>
                    {book.title} by {book.Author?.name ?? "Unknown author"} (
                    {book.published_year})
                  </span>

                  <button
                    type="button"
                    onClick={() => handleEditClick(book)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(book.id)}
                  >
                    Delete
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Authors list */}
      <section>
        <h2>Authors</h2>

        <ul>
          {authors.map((author) => (
            <li key={author.id}>{author.name}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default App;
