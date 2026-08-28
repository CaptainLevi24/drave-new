import { getStore } from "@netlify/blobs";
import { INITIAL_PRODUCTS } from "./data";
import type { Order, Product } from "./types";

// All persistent data (products, orders, uploaded images) lives in Netlify
// Blobs — a simple key/value store that comes free with Netlify hosting.
// No extra account, no API key: Netlify injects the credentials this needs
// automatically at deploy time. Locally, it only works when run via
// `netlify dev` (not plain `next dev`) — see README.

function productsStore() {
  return getStore({ name: "draev-products", consistency: "strong" });
}

function ordersStore() {
  return getStore({ name: "draev-orders", consistency: "strong" });
}

function imagesStore() {
  return getStore({ name: "draev-images", consistency: "strong" });
}

const SEEDED_KEY = "__seeded__";

// The very first time the store is touched in a fresh deploy, it's empty.
// Seed it once from the original hardcoded product list so the storefront
// isn't blank on first launch.
async function ensureSeeded() {
  const store = productsStore();
  const alreadySeeded = await store.get(SEEDED_KEY);
  if (alreadySeeded) return;

  for (const product of INITIAL_PRODUCTS) {
    await store.setJSON(product.id, product);
  }
  await store.set(SEEDED_KEY, "1");
}

export async function listProducts(): Promise<Product[]> {
  await ensureSeeded();
  const store = productsStore();
  const { blobs } = await store.list();
  const products: Product[] = [];
  for (const { key } of blobs) {
    if (key === SEEDED_KEY) continue;
    const p = await store.get(key, { type: "json" });
    if (p) products.push(p as Product);
  }
  // Newest-added first isn't tracked separately; keep stable id order.
  return products.sort((a, b) => a.id.localeCompare(b.id));
}

export async function getProduct(id: string): Promise<Product | null> {
  const store = productsStore();
  const p = await store.get(id, { type: "json" });
  return (p as Product) ?? null;
}

export async function saveProduct(product: Product): Promise<void> {
  await productsStore().setJSON(product.id, product);
}

export async function deleteProduct(id: string): Promise<void> {
  await productsStore().delete(id);
}

export async function listOrders(): Promise<Order[]> {
  const store = ordersStore();
  const { blobs } = await store.list();
  const orders: Order[] = [];
  for (const { key } of blobs) {
    const o = await store.get(key, { type: "json" });
    if (o) orders.push(o as Order);
  }
  // Newest first.
  return orders.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function getOrder(orderId: string): Promise<Order | null> {
  const store = ordersStore();
  const o = await store.get(orderId, { type: "json" });
  return (o as Order) ?? null;
}

export async function saveOrder(order: Order): Promise<void> {
  await ordersStore().setJSON(order.orderId, order);
}

export async function saveImage(
  id: string,
  data: ArrayBuffer,
  contentType: string
): Promise<void> {
  await imagesStore().set(id, data, { metadata: { contentType } });
}

export async function getImage(
  id: string
): Promise<{ data: ArrayBuffer; contentType: string } | null> {
  const store = imagesStore();
  const result = await store.getWithMetadata(id, { type: "arrayBuffer" });
  if (!result) return null;
  const contentType =
    (result.metadata?.contentType as string) || "application/octet-stream";
  return { data: result.data, contentType };
}
