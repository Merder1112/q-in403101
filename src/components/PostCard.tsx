import { addCommentAction, toggleLikeAction } from "@/app/actions";
import type { Post } from "@/lib/community";

type PostCardProps = {
  post: Post;
};

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map(part => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDate(timestamp: string | number) {
  const value = typeof timestamp === "number" ? timestamp : Date.parse(String(timestamp));
  const safeValue = Number.isNaN(value) ? Date.now() : value;
  const date = new Date(safeValue);
  return date.toLocaleString("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function PostCard({ post }: PostCardProps) {
  const initials = getInitials(post.author.name || "IN");
  const liked = post.liked;
  const likeLabel = liked ? "เลิกถูกใจ" : "ถูกใจ";
  const comments = post.comments ?? [];
  const commentCount = post.commentsCount ?? comments.length;

  return (
    <article className="post-card">
      <header className="post-meta">
        <div className="post-author">
          <span className="avatar avatar-sm">{initials}</span>
          <div className="col gap-xs">
            <strong>{post.author.name}</strong>
            <span className="muted micro">{formatDate(post.createdAt)}</span>
          </div>
        </div>
        <div className="post-summary">
          <span>👍 {post.likeCount}</span>
          <span>💬 {commentCount}</span>
        </div>
      </header>

      <p className="post-content">{post.content}</p>

      <div className="post-actions">
        <form action={toggleLikeAction}>
          <input type="hidden" name="postId" value={post.id} />
          <input type="hidden" name="liked" value={liked ? "true" : "false"} />
          <button className={`reaction-button ${liked ? "is-active" : ""}`} type="submit">
            {liked ? "ส่งต่อพลังใจแล้ว" : likeLabel}
          </button>
        </form>
        <span className="muted micro">กดเพื่อ{liked ? "ยกเลิก" : ""}ให้กำลังใจ</span>
      </div>

      <section className="col gap">
        {comments.length > 0 && (
          <ul className="list col gap-xs">
            {comments.map(comment => (
              <li key={comment.id} className="comment">
                <div className="row between align-center">
                  <strong>{comment.author.name}</strong>
                  <span className="muted micro">{formatDate(comment.createdAt)}</span>
                </div>
                <p>{comment.content}</p>
              </li>
            ))}
          </ul>
        )}
        <form action={addCommentAction} className="comment-form">
          <input type="hidden" name="postId" value={post.id} />
          <input
            name="comment"
            placeholder="แบ่งปันความคิดเห็นของคุณ..."
            className="input flex"
            minLength={1}
            required
          />
          <button className="btn secondary" type="submit">
            ส่ง
          </button>
        </form>
      </section>
    </article>
  );
}
