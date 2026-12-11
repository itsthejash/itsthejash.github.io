const postList = document.querySelector("#post-list");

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

if (postList && Array.isArray(posts)) {
  posts.forEach((post, index) => postList.append(createPost(post, index)));
}
