# Josh Hartman — personal site

A lightweight, single-page portfolio built with plain HTML, CSS, and JavaScript. GitHub Pages can serve it directly; there is no build step, backend, or package install.

## Updating the site

- Edit the home/hero copy in `index.html`. The upper-right Writing link points to `writing.html`.
- Edit writing-page headings and navigation copy in `writing.html`. Archive scripts load only from that page.
- Add or update posts in `posts/{year}/posts.json`. Each file is a JSON array, and every post's ISO-formatted date must match its directory year.
- Add each available year once to the `years` array in `posts/index.json`. The page fetches those files, filters out video content, sorts the posts newest-first, and shows 10 posts per page.
- Adjust layout and colors in `styles.css`.

Post text and link labels are rendered as text rather than interpreted as HTML. Image and link destinations are restricted to local paths or safe HTTP(S) URLs.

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

Use ordered `paragraph`, `image`, and `link` blocks to preserve content order. Legacy `paragraphs` and `images` fields remain supported. If any manifest or year file cannot be loaded, the page displays an archive error instead of silently showing an empty list.
