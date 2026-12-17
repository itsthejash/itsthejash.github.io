#!/usr/bin/env python3
"""Preview or publish a plain-text draft to the static post archive."""

from __future__ import annotations

import html
import json
import re
import shutil
import sys
import tempfile
import unicodedata
from datetime import date
from pathlib import Path
from urllib.parse import quote
from uuid import uuid4

ROOT = Path(__file__).resolve().parent.parent
DRAFTS_DIR = ROOT / "drafts"
POSTS_DIR = ROOT / "posts"
IMAGES_DIR = ROOT / "images" / "posts"
PREVIEW_FILE = ROOT / "preview.html"
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp"}


class DraftError(Exception):
    """An expected validation or publishing error."""


def usage() -> str:
    return f"Usage: python3 scripts/post_draft.py <draft-folder> <preview|post>"


def slugify(value: str) -> str:
    normalized = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    slug = re.sub(r"[^a-z0-9]+", "-", normalized.lower()).strip("-")
    if not slug:
        raise DraftError("Draft folder name must contain letters or numbers.")
    return slug


def read_draft(folder_name: str) -> tuple[Path, str, str, list[Path]]:
    if (
        not folder_name
        or folder_name in {".", ".."}
        or "/" in folder_name
        or "\\" in folder_name
        or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9 _.-]*", folder_name)
    ):
        raise DraftError("Draft folder must be a simple name directly under drafts/.")

    draft_dir = DRAFTS_DIR / folder_name
    if draft_dir.is_symlink() or not draft_dir.is_dir() or draft_dir.resolve().parent != DRAFTS_DIR.resolve():
        raise DraftError(f"Draft folder does not exist directly under drafts/: {folder_name}")

    body_file = draft_dir / "post.txt"
    if body_file.is_symlink() or not body_file.is_file():
        raise DraftError(f"Draft requires a regular post.txt file: {body_file.relative_to(ROOT)}")

    try:
        text = body_file.read_text(encoding="utf-8").strip()
    except UnicodeDecodeError as error:
        raise DraftError(f"post.txt must be valid UTF-8: {error}") from error
    if not text:
        raise DraftError("post.txt must contain post text.")

    image_files: list[Path] = []
    for path in sorted(draft_dir.iterdir(), key=lambda item: (item.name.casefold(), item.name)):
        if path.name == "post.txt":
            continue
        if path.is_symlink():
            raise DraftError(f"Symbolic links are not allowed in draft folders: {path.name}")
        if not path.is_file():
            raise DraftError(f"Draft folders may contain only post.txt and image files: {path.name}")
        if path.suffix.lower() not in IMAGE_EXTENSIONS:
            raise DraftError(f"Unsupported draft file (use JPG, PNG, GIF, or WebP): {path.name}")
        if path.stat().st_size == 0:
            raise DraftError(f"Image file is empty: {path.name}")
        image_files.append(path)

    return draft_dir, text, slugify(folder_name), image_files


def paragraph_texts(body: str) -> list[str]:
    paragraphs = [part.strip() for part in re.split(r"\n\s*\n", body)]
    return [paragraph for paragraph in paragraphs if paragraph]


def content_text(blocks: list[dict]) -> str:
    paragraphs = []
    for block in blocks:
        if block.get("type") == "paragraph":
            content = block.get("content", [])
            paragraphs.append(
                "".join(part.get("text", "") for part in content if isinstance(part, dict))
            )
        elif block.get("type") == "link" and isinstance(block.get("text"), str):
            paragraphs.append(block["text"])
    return "\n\n".join(paragraphs)


def excerpt_from_blocks(blocks: list[dict]) -> str:
    return content_text(blocks)[:100]


def make_post(folder_name: str, body: str, slug: str, images: list[Path], today: date) -> dict:
    paragraphs = paragraph_texts(body)
    if not paragraphs:
        raise DraftError("post.txt must contain at least one paragraph.")

    title = re.sub(r"[-_.]+", " ", folder_name)
    title = re.sub(r"\s+", " ", title).strip().title()

    year = str(today.year)
    blocks = [{"type": "paragraph", "content": [{"text": paragraph}]} for paragraph in paragraphs]
    for index, image in enumerate(images, start=1):
        alt = re.sub(r"[-_.]+", " ", image.stem).strip()
        alt = re.sub(r"\s+", " ", alt).capitalize() or f"Image {index} for {title}"
        filename = f"{slug}-{index:02d}{image.suffix.lower()}"
        blocks.append(
            {
                "type": "image",
                "src": f"images/posts/{year}/{filename}",
                "alt": alt,
            }
        )

    return {
        "id": str(uuid4()),
        "date": today.isoformat(),
        "type": "photo" if images else "regular",
        "category": "Photo" if images else "Post",
        "title": title,
        "draftKey": f"drafts/{folder_name.casefold()}",
        "excerpt": excerpt_from_blocks(blocks),
        "blocks": blocks,
    }


def render_preview(post: dict, draft_dir: Path, images: list[Path]) -> str:
    title = html.escape(post["title"])
    date_text = html.escape(post["date"])
    category = html.escape(post["category"])
    excerpt = html.escape(post["excerpt"])
    paragraphs = "\n".join(
        f'            <p>{html.escape(block["content"][0]["text"])}</p>'
        for block in post["blocks"]
        if block["type"] == "paragraph"
    )
    figures = []
    for image in images:
        source = quote(f"drafts/{draft_dir.name}/{image.name}", safe="/")
        alt = html.escape(
            re.sub(r"[-_.]+", " ", image.stem).strip().capitalize()
            or f"Image for {post['title']}"
        )
        figures.append(
            f'            <figure class="post-image"><img src="{source}" alt="{alt}"></figure>'
        )
    media = "\n".join(figures)

    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light dark">
    <meta name="theme-color" content="#17201a" media="(prefers-color-scheme: dark)">
    <title>{title} — Post preview</title>
    <link rel="stylesheet" href="styles.css">
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <nav class="page-nav" aria-label="Preview navigation"><a href="writing.html">Blog</a></nav>
    <main id="main">
      <section class="writing-section page-width" aria-labelledby="preview-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow section-eyebrow">Post preview</p>
            <h2 id="preview-title">{title}</h2>
          </div>
        </div>
        <article class="post-card">
          <div class="post-meta">
            <span class="post-category">{category}</span>
            <time datetime="{date_text}">{date_text}</time>
          </div>
          <div class="post-content">
            <h3>{title}</h3>
            <p class="post-excerpt">{excerpt}</p>
            <div class="post-body">
{paragraphs}
{media}
            </div>
          </div>
        </article>
      </section>
    </main>
  </body>
</html>
"""


def load_json(path: Path, expected_type: type, *, missing_ok: bool = False) -> object:
    try:
        content = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        if missing_ok:
            return []
        raise DraftError(f"Required file not found: {path.relative_to(ROOT)}") from None
    except json.JSONDecodeError as error:
        raise DraftError(f"Invalid JSON in {path.relative_to(ROOT)}: {error}") from error
    if not isinstance(content, expected_type):
        raise DraftError(f"{path.relative_to(ROOT)} must contain a JSON {expected_type.__name__}.")
    return content


def write_json_atomically(path: Path, value: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        mode="w", encoding="utf-8", dir=path.parent, delete=False, prefix=f".{path.name}."
    ) as temporary:
        json.dump(value, temporary, ensure_ascii=False, indent=2)
        temporary.write("\n")
        temporary_path = Path(temporary.name)
    temporary_path.replace(path)


def publish(post: dict, images: list[Path]) -> None:
    year = post["date"][:4]
    year_file = POSTS_DIR / year / "posts.json"
    manifest = load_json(POSTS_DIR / "index.json", dict)
    years = manifest.get("years")
    if (
        not isinstance(years, list)
        or any(not isinstance(item, int) or isinstance(item, bool) or item < 1000 or item > 9999 for item in years)
        or len(set(years)) != len(years)
    ):
        raise DraftError("posts/index.json must contain a unique years array of four-digit integers.")
    year_posts = load_json(year_file, list, missing_ok=int(year) not in years)

    all_posts: list[dict] = []
    for existing_year in years:
        posts_path = POSTS_DIR / str(existing_year) / "posts.json"
        loaded = load_json(posts_path, list)
        if any(not isinstance(existing, dict) for existing in loaded):
            raise DraftError(f"{posts_path.relative_to(ROOT)} must contain post objects.")
        all_posts.extend(loaded)
    if year not in years:
        all_posts.extend(year_posts)

    draft_key = post["draftKey"]
    if any(existing.get("draftKey") == draft_key for existing in all_posts):
        raise DraftError(f"This draft has already been published (draft key: {draft_key}).")
    if any(existing.get("id") == post["id"] for existing in all_posts):
        raise DraftError(f"Generated post ID already exists: {post['id']}. Please retry.")

    destination_dir = IMAGES_DIR / year
    image_destinations = [ROOT / block["src"] for block in post["blocks"] if block["type"] == "image"]
    for destination in image_destinations:
        if destination.exists():
            raise DraftError(f"Refusing to overwrite an existing image: {destination.relative_to(ROOT)}")

    year_posts.append(post)
    year_posts.sort(key=lambda item: (item.get("date", ""), item.get("id", "")), reverse=True)
    updated_years = sorted(set(years) | {int(year)}, reverse=True)

    copied: list[Path] = []
    try:
        destination_dir.mkdir(parents=True, exist_ok=True)
        for source, destination in zip(images, image_destinations):
            shutil.copyfile(source, destination)
            copied.append(destination)

        write_json_atomically(year_file, year_posts)
        write_json_atomically(POSTS_DIR / "index.json", {"years": updated_years})
    except OSError:
        for destination in copied:
            destination.unlink(missing_ok=True)
        raise


def main(arguments: list[str]) -> int:
    if len(arguments) != 2 or arguments[1] not in {"preview", "post"}:
        print(usage(), file=sys.stderr)
        return 2

    folder_name, action = arguments
    try:
        draft_dir, body, slug, images = read_draft(folder_name)
        post = make_post(folder_name, body, slug, images, date.today())
        if action == "preview":
            PREVIEW_FILE.write_text(render_preview(post, draft_dir, images), encoding="utf-8")
            print(f"Preview written to {PREVIEW_FILE.relative_to(ROOT)}")
        else:
            publish(post, images)
            print(f"Published {post['id']} to posts/{post['date'][:4]}/posts.json")
    except (DraftError, OSError) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
