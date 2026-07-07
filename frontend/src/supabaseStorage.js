const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const productImagesBucket = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || "product-images";
const productImageUploadTimeoutMs = 15000;

let supabasePromise;

async function getSupabaseClient() {
  if (!isSupabaseStorageConfigured()) {
    return null;
  }

  supabasePromise ??= import("@supabase/supabase-js")
    .then(({ createClient }) => createClient(supabaseUrl, supabasePublishableKey));

  return supabasePromise;
}

function fileExtension(file) {
  const fromName = file.name?.split(".").pop()?.toLowerCase();

  if (fromName && /^[a-z0-9]+$/.test(fromName)) {
    return fromName;
  }

  return file.type.split("/").pop() || "bin";
}

export function isSupabaseStorageConfigured() {
  return Boolean(supabaseUrl && supabasePublishableKey);
}

function withTimeout(promise, timeoutMs, message) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = globalThis.setTimeout(() => reject(new Error(message)), timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    globalThis.clearTimeout(timeoutId);
  });
}

async function uploadProductImageToSupabase(file) {
  const supabase = await getSupabaseClient();

  if (!supabase) {
    throw new Error("Supabase image storage is not configured.");
  }

  const extension = fileExtension(file);
  const path = `products/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from(productImagesBucket)
    .upload(path, file, {
      cacheControl: "31536000",
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage
    .from(productImagesBucket)
    .getPublicUrl(path);

  return data.publicUrl;
}

export async function uploadProductImage(file) {
  return withTimeout(
    uploadProductImageToSupabase(file),
    productImageUploadTimeoutMs,
    "Supabase image upload timed out.",
  );
}
