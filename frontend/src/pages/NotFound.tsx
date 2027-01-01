import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';

export default function NotFound() {
  return (
    <Layout>
      <div className="mx-auto max-w-xl text-center">
        <h1 className="title">404</h1>
        <p className="mt-4 text-lg text-muted">This page wandered off. Let's get you back.</p>
        <Link to="/" className="mt-8 button">
          Back home
        </Link>
      </div>
    </Layout>
  );
}
