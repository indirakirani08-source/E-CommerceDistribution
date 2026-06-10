import Link from 'next/link';

export default function AdminPage() {
  return (
    <div style={{ padding: '20px' }}>
      <h1>Admin Dashboard</h1>
      <p>Selamat datang di panel kendali utama.</p>
      
      <hr style={{ margin: '20px 0' }} />

      <nav>
        <Link href="/admin/products" style={{ color: 'blue', textDecoration: 'underline' }}>
          Kelola Produk 
        </Link>
      </nav>
    </div>
  );
}