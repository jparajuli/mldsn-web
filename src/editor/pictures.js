// Shrinks a photo before uploading, so it loads quickly on slow connections.
export async function uploadPicture(supabase, userId, file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Choose a JPG, PNG or WebP picture.");
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error("That picture could not be read."); });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const make = type => new Promise(done => canvas.toBlob(done, type, 0.82));
  let blob = await make("image/webp");
  if (blob?.type !== "image/webp") blob = await make("image/jpeg"); // some browsers cannot make WebP
  if (!blob || blob.size > 1048576) throw new Error("The picture is still over 1 MB. Choose a smaller one.");
  const name = `${userId}/${crypto.randomUUID()}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
  const { error } = await supabase.storage.from("post-images").upload(name, blob, { contentType: blob.type, cacheControl: "31536000" });
  if (error) throw new Error("The picture was not uploaded. Please try again.");
  return supabase.storage.from("post-images").getPublicUrl(name).data.publicUrl;
}
