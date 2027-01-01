import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { BLOG_POSTS } from '../data/blogPosts';

export default function Blog() {
  return (
    <Layout title="Blog" lead="Tactics, teardowns, and data from high-converting stores.">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-6 md:grid-cols-3">
          {BLOG_POSTS.map((p) => (
            <Link
              key={p.slug}
              to={`/blog/${p.slug}`}
              className="flex flex-col rounded-card bg-card p-6 transition-all"
            >
              <span className="w-fit rounded-full bg-sand px-3 py-1 text-xs font-semibold text-accent">
                {p.tag}
              </span>
              <h3 className="mt-4 text-lg font-bold leading-snug">{p.title}</h3>
              <p className="mt-2 flex-1 text-sm text-muted">{p.excerpt}</p>
              <span className="mt-4 text-xs text-muted">{p.date}</span>
            </Link>
          ))}
        </div>
      </div>
    </Layout>
  );
}
