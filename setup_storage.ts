import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0'
import { readFileSync } from 'node:fs'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const SUPABASE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
  Deno.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

async function main() {
  // Create bucket if not exists
  const { data: buckets } = await supabase.storage.listBuckets()
  if (!buckets?.find(b => b.name === 'twibbon-assets')) {
    const { error } = await supabase.storage.createBucket('twibbon-assets', {
      public: true,
      fileSizeLimit: 52428800, // 50MB
      allowedMimeTypes: ['image/png', 'image/jpeg', 'video/webm']
    })
    if (error) {
      console.error("Failed to create bucket:", error.message)
      Deno.exit(1)
    }
    console.log("Bucket 'twibbon-assets' created successfully.")
  } else {
    console.log("Bucket 'twibbon-assets' already exists.")
  }

  // Upload TWIBBON_PANITIA.webm
  try {
    const dataPanitia = Deno.readFileSync('./TWIBBON_PANITIA.webm')
    const { data: up1, error: err1 } = await supabase.storage
      .from('twibbon-assets')
      .upload('TWIBBON_PANITIA.webm', dataPanitia, { contentType: 'video/webm', upsert: true })
    if (err1) throw err1
    console.log("Uploaded TWIBBON_PANITIA.webm")

    // Get public URL and save to DB
    const url1 = supabase.storage.from('twibbon-assets').getPublicUrl('TWIBBON_PANITIA.webm').data.publicUrl
    await supabase.from('twibbon_frames').upsert({
      name: 'Twibbon Panitia',
      video_url: url1,
      target_role: 'panitia',
    }, { onConflict: 'name' })

  } catch (e) {
    console.error("Error uploading panitia:", e.message)
  }

  // Upload TWIBBON_PESERTA.webm
  try {
    const dataPeserta = Deno.readFileSync('./TWIBBON_PESERTA.webm')
    const { data: up2, error: err2 } = await supabase.storage
      .from('twibbon-assets')
      .upload('TWIBBON_PESERTA.webm', dataPeserta, { contentType: 'video/webm', upsert: true })
    if (err2) throw err2
    console.log("Uploaded TWIBBON_PESERTA.webm")

    // Get public URL and save to DB
    const url2 = supabase.storage.from('twibbon-assets').getPublicUrl('TWIBBON_PESERTA.webm').data.publicUrl
    await supabase.from('twibbon_frames').upsert({
      name: 'Twibbon Peserta',
      video_url: url2,
      target_role: 'participant',
    }, { onConflict: 'name' })

  } catch (e) {
    console.error("Error uploading peserta:", e.message)
  }

  console.log("Done!")
}

main()
