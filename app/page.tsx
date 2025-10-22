'use client';

import React, { useEffect, useRef, useState } from 'react';
import { databases, ID } from '../lib/appwrite';

type Product = {
  $id: string;
  name: string;
  price: number;
  description?: string;
  category?: string;
  inStock?: boolean;
};

const DB_ID = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID;
const COLLECTION_ID = process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_ID;

export default function Page() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // form state for creating/updating
  const [form, setForm] = useState({
    name: '',
    price: '',
    description: '',
    category: '',
    inStock: true,
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  const isMountedRef = useRef(true);

  // fetch products (defensive mapping to Product[])
  const fetchProducts = async () => {
    if (!DB_ID || !COLLECTION_ID) {
      setError('Appwrite DB/Collection ID is not configured. Check your .env.local.');
      setProducts([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await databases.listDocuments(DB_ID, COLLECTION_ID);

      const docs = (res.documents ?? []).map((d: any) => ({
        $id: String(d.$id ?? ''),
        name: String(d.name ?? ''),
        price:
          typeof d.price === 'number'
            ? d.price
            : parseFloat(String(d.price ?? '0')) || 0,
        description: d.description ?? '',
        category: d.category ?? '',
        inStock:
          typeof d.inStock === 'boolean'
            ? d.inStock
            : String(d.inStock) === 'true' || Boolean(d.inStock),
      })) as Product[];

      if (!isMountedRef.current) return;
      setProducts(docs);
    } catch (err: any) {
      if (!isMountedRef.current) return;
      setError(err?.message || 'Failed to fetch products');
      setProducts([]);
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    fetchProducts();
    return () => {
      isMountedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // create product
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.name || !form.price) {
      setError('Name and price are required.');
      return;
    }

    if (!DB_ID || !COLLECTION_ID) {
      setError('Missing Appwrite configuration.');
      return;
    }

    try {
      const payload = {
        name: form.name,
        price: parseFloat(form.price),
        description: form.description || '',
        category: form.category || '',
        inStock: !!form.inStock,
      };
      await databases.createDocument(DB_ID, COLLECTION_ID, ID.unique(), payload);
      setForm({ name: '', price: '', description: '', category: '', inStock: true });
      fetchProducts();
    } catch (err: any) {
      setError(err?.message || 'Failed to create product');
    }
  };

  // start editing: populate form
  const startEdit = (p: Product) => {
    setEditingId(p.$id);
    setForm({
      name: p.name,
      price: String(p.price ?? ''),
      description: p.description ?? '',
      category: p.category ?? '',
      inStock: p.inStock ?? true,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // update product
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    if (!DB_ID || !COLLECTION_ID) {
      setError('Missing Appwrite configuration.');
      return;
    }

    setError(null);

    try {
      const payload = {
        name: form.name,
        price: parseFloat(form.price),
        description: form.description || '',
        category: form.category || '',
        inStock: !!form.inStock,
      };
      await databases.updateDocument(DB_ID, COLLECTION_ID, editingId, payload);
      setEditingId(null);
      setForm({ name: '', price: '', description: '', category: '', inStock: true });
      fetchProducts();
    } catch (err: any) {
      setError(err?.message || 'Failed to update product');
    }
  };

  // delete
  const handleDelete = async (id: string) => {
    if (!confirm('Delete this product?')) return;
    if (!DB_ID || !COLLECTION_ID) {
      alert('Missing Appwrite configuration.');
      return;
    }
    try {
      await databases.deleteDocument(DB_ID, COLLECTION_ID, id);
      setProducts((p) => p.filter((x) => x.$id !== id));
    } catch (err: any) {
      alert(err?.message || 'Failed to delete');
    }
  };

  return (
    <main className="min-h-screen p-6 max-w-5xl mx-auto bg-white text-black">
      <header className="mb-6">
        <h1 className="text-3xl font-semibold">ProductApp</h1>
        <p className="text-sm text-zinc-600 mt-1">Fuji product manager</p>
      </header>

      <section className="mb-8 bg-white rounded shadow-sm border border-zinc-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-medium">{editingId ? 'Update Product' : 'Add New Product'}</h2>
          {loading && <span className="text-sm text-zinc-600">Refreshing…</span>}
        </div>

        <form onSubmit={editingId ? handleUpdate : handleCreate} className="grid gap-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="col-span-2 p-3 rounded border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-red-300 text-black bg-white"
              placeholder="Product name"
              required
            />
            <input
              type="number"
              step="0.01"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              className="p-3 rounded border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-red-300 text-black bg-white"
              placeholder="0.00"
              required
            />
          </div>

          <textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="w-full p-3 rounded border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-red-300 text-black bg-white"
            rows={3}
            placeholder="Optional description"
          />

          <div className="grid grid-cols-2 gap-4">
            <input
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="p-3 rounded border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-red-300 text-black bg-white"
              placeholder="Category (optional)"
            />

            <select
              value={String(form.inStock)}
              onChange={(e) => setForm((f) => ({ ...f, inStock: e.target.value === 'true' }))}
              className="p-3 rounded border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-red-300 text-black bg-white"
            >
              <option value="true">In stock</option>
              <option value="false">Out of stock</option>
            </select>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="px-4 py-2 rounded bg-red-600 hover:bg-red-700 text-white font-medium"
            >
              {editingId ? 'Update' : 'Create'}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm({ name: '', price: '', description: '', category: '', inStock: true });
                }}
                className="px-4 py-2 rounded border border-zinc-300 text-black bg-white"
              >
                Cancel
              </button>
            )}

            <button
              type="button"
              onClick={() => { setForm({ name: '', price: '', description: '', category: '', inStock: true }); setEditingId(null); }}
              className="ml-auto px-3 py-1 rounded text-sm border border-transparent text-red-600 hover:underline"
            >
              Reset
            </button>
          </div>

          {error && <p className="text-sm text-red-700 mt-1">{error}</p>}
        </form>
      </section>

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl">Product List</h2>
          <span className="text-sm text-zinc-600">{products.length} items</span>
        </div>

        {!DB_ID || !COLLECTION_ID ? (
          <div className="p-4 rounded border bg-red-50 text-sm text-red-800 border-red-100">
            Appwrite database or collection ID is missing. Make sure NEXT_PUBLIC_APPWRITE_DATABASE_ID and NEXT_PUBLIC_APPWRITE_COLLECTION_ID are set in .env.local.
          </div>
        ) : loading ? (
          <p className="text-zinc-600">Loading products…</p>
        ) : products.length === 0 ? (
          <p className="text-zinc-600">No products yet.</p>
        ) : (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
            {products.map((p) => (
              <article key={p.$id} className="p-4 rounded border border-zinc-200 bg-white flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-lg text-black">{p.name}</h3>
                      <p className="text-sm text-zinc-500 mt-1">{p.category}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-black">${Number(p.price).toFixed(2)}</p>
                      <p className="text-sm text-zinc-500">{p.inStock ? 'In stock' : 'Out of stock'}</p>
                    </div>
                  </div>

                  {p.description && <p className="mt-3 text-sm text-black/85">{p.description}</p>}
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => startEdit(p)}
                    className="px-3 py-1 rounded border border-red-600 text-red-600 hover:bg-red-50"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(p.$id)}
                    className="px-3 py-1 rounded bg-red-600 text-white hover:bg-red-700"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

