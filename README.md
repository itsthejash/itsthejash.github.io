# Josh Hartman — personal site

A lightweight, responsive portfolio built with plain HTML, CSS, and JavaScript. GitHub Pages can serve it directly; there is no build step, backend, or package install.

The site stays static on GitHub Pages. Python 3 (standard library only) is used locally to turn text drafts into the existing JSON archive; it is not needed to serve the site.

## Updating the site

- Edit the home/hero copy in `index.html`. The upper-right Blog link points to `writing.html`.
- Edit writing-page headings and navigation copy in `writing.html`. Archive scripts load only from that page.
- Add or update posts in `posts/{year}/posts.json`. Each file is a JSON array, and every post's ISO-formatted date must match its directory year.
- Add each available year once to the `years` array in `posts/index.json`. The page fetches those files, filters out video content, sorts the posts newest-first, and shows 10 posts per page.
- Use the draft workflow below to preview or publish a local post without manually editing the archive JSON.
- Adjust layout and colors in `styles.css`.

Post text and link labels are rendered as text rather than interpreted as HTML. Image and link destinations are restricted to local paths or safe HTTP(S) URLs.

### Draft-to-post workflow

Create a folder directly under `drafts/` and add a UTF-8 `post.txt` file. Separate paragraphs with blank lines. Optionally add JPG, JPEG, PNG, GIF, or WebP images directly in the same folder; those files are included in filename order. Other files and nested folders are rejected.

Run the script from the repository root with exactly two arguments:

```sh
python3 scripts/post_draft.py <draft-folder> preview
python3 scripts/post_draft.py <draft-folder> post
```

For example, `drafts/weekend-ride/post.txt` can be previewed with `python3 scripts/post_draft.py weekend-ride preview`.

The title is derived from the folder name by replacing separators with spaces and title-casing it. The excerpt is exactly the first 100 characters of the full text, which remains in paragraph blocks without truncation. HTML is displayed as escaped text, not markup. Image alt text and stable image filenames are derived from the draft folder and image filenames. Each publish gets a UUID post ID; the stable `draftKey` is `drafts/<case-folded-folder-name>`, so repeated attempts are rejected even though IDs are regenerated.

`preview` writes a styled `preview.html` at the repository root and leaves the archive unchanged. This generated file is ignored by Git; open it in a browser to review the post and draft images. `post` uses the current local date, copies images into `images/posts/{year}/`, appends the post to `posts/{year}/posts.json` in newest-first order, and updates `posts/index.json` if the year is new.

### Post content format

The year-based archive contains the non-video posts imported from the public `jash.me` feed. Posts with video content are excluded. Imported post photos are stored locally under `images/posts/{year}/`, so the site does not depend on Tumblr to display them. To add another local image, place the file in the repository's `images/` folder and use its path relative to the site root. Image `alt` text is required; captions are optional.

The manifest lists year directories:

```json
{
  "years": [2025, 2024]
}
```

For example, add this entry to `posts/2025/posts.json`:

```json
[
  {
    "date": "2025-06-08",
    "title": "A walk after the rain",
    "category": "Photo",
    "excerpt": [{ "text": "The neighborhood felt different after a little rain." }],
    "blocks": [
      {
        "type": "image",
        "src": "images/walk-after-rain.jpg",
        "alt": "Rain shining on the leaves along a quiet path",
        "caption": "A quiet path close to home."
      },
      {
        "type": "paragraph",
        "content": [
          { "text": "A note with a " },
          { "text": "source link", "href": "https://example.com" },
          { "text": "." }
        ]
      },
      {
        "type": "link",
        "text": "Related article",
        "href": "https://example.com/article"
      }
    ]
  }
]
```

Use ordered `paragraph`, `image`, and `link` blocks to preserve content order. Each post's `excerpt` is the first 100 characters of its textual content; keep the complete text in paragraph blocks. Legacy `paragraphs` and `images` fields remain supported. If any manifest or year file cannot be loaded, the page displays an archive error instead of silently showing an empty list.
