const postList = document.querySelector("#post-list");
const postError = document.querySelector("#post-error");
const pagination = document.querySelector("#post-pagination");
const previousPageButton = document.querySelector("#previous-page");
const nextPageButton = document.querySelector("#next-page");
const pageStatus = document.querySelector("#page-status");
const postsPerPage = 10;
let allPosts = [];
let currentPage = 1;

function formatDate(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

function getSafeImageSource(source) {
  if (typeof source !== "string" || !source.trim()) return null;

  const value = source.trim();
  if (value.startsWith("//") || (/^[a-z][a-z\d+.-]*:/i.test(value) && !/^https:/i.test(value))) {
    return null;
  }

  try {
    const url = new URL(value, document.baseURI);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
    if (url.origin === window.location.origin) return url.href;
  } catch {
    return null;
  }

  return null;
}

function createPostImage(image, postTitle) {
  if (!image || typeof image !== "object" || typeof image.alt !== "string") {
    console.error(`Skipping an image in "${postTitle}": provide an image object with alt text.`);
    return null;
  }

  const source = getSafeImageSource(image.src);
  if (!source) {
    console.error(`Skipping an image in "${postTitle}": src must be a local path or HTTPS URL.`);
    return null;
  }
  if (image.caption !== undefined && typeof image.caption !== "string") {
    console.error(`Skipping an image in "${postTitle}": caption must be text.`);
    return null;
  }

  const figure = document.createElement("figure");
  figure.className = "post-image";

  const element = document.createElement("img");
  element.src = source;
  element.alt = image.alt;
  element.loading = "lazy";
  element.decoding = "async";
  figure.append(element);

  if (image.caption) {
    const caption = document.createElement("figcaption");
    caption.textContent = image.caption;
    figure.append(caption);
  }

  return figure;
}

function getSafeLinkDestination(destination) {
  if (typeof destination !== "string" || !destination.trim() || destination.trim().startsWith("//")) {
    return null;
  }

  try {
    const url = new URL(destination, document.baseURI);
    if ((url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password) {
      return url.href;
    }
    if (url.origin === window.location.origin) return url.href;
  } catch {
    return null;
  }

  return null;
}

function appendInlineContent(container, content, postTitle) {
  (Array.isArray(content) ? content : []).forEach((part) => {
    if (typeof part.text !== "string") return;

    const destination = part.href && getSafeLinkDestination(part.href);
    const element = destination ? document.createElement("a") : document.createDocumentFragment();
    if (destination) {
      element.href = destination;
      element.target = "_blank";
      element.rel = "noopener noreferrer";
    }

    const lines = part.text.split("\n");
    lines.forEach((line, index) => {
      if (index > 0) element.append(document.createElement("br"));
      element.append(document.createTextNode(line));
    });

    if (part.href && !destination) {
      console.error(`Skipping an unsafe link in "${postTitle}".`);
    }
    container.append(element);
  });
}

function appendPostBlock(container, block, postTitle) {
  if (block.type === "paragraph") {
    const paragraph = document.createElement("p");
    appendInlineContent(paragraph, block.content, postTitle);
    container.append(paragraph);
  } else if (block.type === "image") {
    const figure = createPostImage(block, postTitle);
    if (figure) container.append(figure);
  } else if (block.type === "link") {
    const destination = getSafeLinkDestination(block.href);
    if (!destination || typeof block.text !== "string") {
      console.error(`Skipping an unsafe or incomplete link in "${postTitle}".`);
      return;
    }

    const link = document.createElement("a");
    link.className = "post-link";
    link.href = destination;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = block.text;
    container.append(link);
  }
}

function createPost(post, index) {
  const article = document.createElement("article");
  article.className = "post-card";

  const meta = document.createElement("div");
  meta.className = "post-meta";

  const category = document.createElement("span");
  category.className = "post-category";
  category.textContent = post.category;

  const date = document.createElement("time");
  date.dateTime = post.date;
  date.textContent = formatDate(post.date);
  meta.append(category, date);

  const content = document.createElement("div");
  content.className = "post-content";

  if (post.title) {
    const title = document.createElement("h3");
    title.textContent = post.title;
    content.append(title);
  }

  if (post.excerpt) {
    const excerpt = document.createElement("p");
    excerpt.className = "post-excerpt";
    if (Array.isArray(post.excerpt)) {
      appendInlineContent(excerpt, post.excerpt, post.title || `post ${index + 1}`);
    } else {
      excerpt.textContent = post.excerpt;
    }
    content.append(excerpt);
  }

  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = (post.title || post.type === "video") ? "Read post" : "View post";
  const body = document.createElement("div");
  body.className = "post-body";
  if (Array.isArray(post.blocks)) {
    post.blocks.forEach((block) => appendPostBlock(body, block, post.title || `post ${index + 1}`));
  } else {
    (post.paragraphs || []).forEach((text) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      body.append(paragraph);
    });
    if (post.images !== undefined && !Array.isArray(post.images)) {
      console.error(`Skipping images in "${post.title}": images must be an array.`);
    } else {
      (post.images || []).forEach((image) => {
        const figure = createPostImage(image, post.title);
        if (figure) body.append(figure);
      });
    }
  }
  if (body.childNodes.length) {
    details.append(summary, body);
    content.append(details);
  }

  const number = document.createElement("span");
  number.className = "post-number";
  number.setAttribute("aria-hidden", "true");
  number.textContent = String(index + 1).padStart(2, "0");

  article.append(meta, content, number);
  return article;
}

async function fetchArchiveFile(path) {
  const response = await fetch(new URL(path, document.baseURI));
  if (!response.ok) {
    throw new Error(`${path} returned HTTP ${response.status}`);
  }
  return response.json();
}

function isVideoPost(post) {
  return post?.type?.toLowerCase() === "video"
    || (Array.isArray(post?.blocks) && post.blocks.some((block) => block?.type?.toLowerCase() === "video"));
}

function renderPage() {
  const totalPages = Math.ceil(allPosts.length / postsPerPage);
  const start = (currentPage - 1) * postsPerPage;
  const pagePosts = allPosts.slice(start, start + postsPerPage);

  postList.replaceChildren();
  pagePosts.forEach((post, index) => postList.append(createPost(post, start + index)));

  const firstPost = start + 1;
  const lastPost = start + pagePosts.length;
  pageStatus.textContent = `Page ${currentPage} of ${totalPages} - posts ${firstPost}-${lastPost} of ${allPosts.length}`;
  pagination.hidden = totalPages <= 1;
  previousPageButton.disabled = currentPage === 1;
  nextPageButton.disabled = currentPage === totalPages;
}

async function loadPosts() {
  try {
    const manifest = await fetchArchiveFile("posts/index.json");
    if (
      !manifest
      || !Array.isArray(manifest.years)
      || manifest.years.length === 0
      || manifest.years.some((year) => !Number.isInteger(year) || year < 1000 || year > 9999)
      || new Set(manifest.years).size !== manifest.years.length
    ) {
      throw new Error("posts/index.json must contain a unique list of four-digit years.");
    }

    const yearFiles = await Promise.all(manifest.years.map(async (year) => {
      const path = `posts/${year}/posts.json`;
      const posts = await fetchArchiveFile(path);
      if (!Array.isArray(posts)) {
        throw new Error(`${path} must contain a JSON array.`);
      }
      if (
        posts.some((post) => !post
          || typeof post.date !== "string"
          || !/^\d{4}-\d{2}-\d{2}$/.test(post.date)
          || post.date.slice(0, 4) !== String(year))
      ) {
        throw new Error(`${path} contains a post with a missing or mismatched date.`);
      }
      return posts;
    }));

    allPosts = yearFiles
      .flat()
      .filter((post) => !isVideoPost(post))
      .sort((first, second) => second.date.localeCompare(first.date));
    if (allPosts.length === 0) {
      throw new Error("No non-video posts were found in the archive.");
    }

    currentPage = 1;
    postError.hidden = true;
    renderPage();
  } catch (error) {
    console.error("Unable to load the post archive.", error);
    postList.replaceChildren();
    pagination.hidden = true;
    postError.hidden = false;
    const details = error instanceof Error ? ` ${error.message}` : "";
    postError.textContent = `Unable to load posts. Please try again later.${details}`;
  }
}

if (previousPageButton) previousPageButton.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage -= 1;
    renderPage();
  }
});

if (nextPageButton) nextPageButton.addEventListener("click", () => {
  const totalPages = Math.ceil(allPosts.length / postsPerPage);
  if (currentPage < totalPages) {
    currentPage += 1;
    renderPage();
  }
});

if (postList) loadPosts();
