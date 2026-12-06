const postList = document.querySelector("#post-list");

function formatDate(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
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

  const title = document.createElement("h3");
  title.textContent = post.title;

  const excerpt = document.createElement("p");
  excerpt.className = "post-excerpt";
  excerpt.textContent = post.excerpt;

  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = "Read note";
  const body = document.createElement("div");
  body.className = "post-body";
  post.paragraphs.forEach((text) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    body.append(paragraph);
  });
  details.append(summary, body);
  content.append(title, excerpt, details);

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

document.querySelector("#current-year").textContent = String(new Date().getFullYear());
