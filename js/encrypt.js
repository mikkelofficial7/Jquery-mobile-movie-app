let iv = "";
let ivGemini = "";
let password = "";
let templateGeminiSearch = "";
let templateGeminiSearchImage = "";

const ciphertext = "gL+BlN25mO7/Zj9re+B6GMTCzKUVoALwIDmm7un+6W63Kr498V7SzQPVZuhAaJAO"
const cipherGemini = "4LLV8E6s0gD9Z1jFfIt0YmuY8oJ53OvKORJ9makgqyUed3y2Nsq6hniPRj9/jIFY6CBhdeI7eg=="

const AiModel = "Google AI Studio"
const baseImageLoad = "https://image.tmdb.org/t/p/w300_and_h450_bestv2"
const baseBackdropLoad = "https://image.tmdb.org/t/p/w1280"
const baseProviderLogoLoad = "https://image.tmdb.org/t/p/w92"
const baseStillLoad = "https://image.tmdb.org/t/p/w300"
const baseUrlTmdb = "https://api.themoviedb.org/3/"
const baseUrl = "https://findyourmovi.vercel.app/"
const getGeminiUrl = (model) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
const defaultMovieImage = "/assets/default_movie.png"
const defaultActorImage = "/assets/default_actor.jpg"
const defaultActressImage = "/assets/default_actress.jpg"
const defaultCastBannerImage = "/assets/default_img_bg.png"
const defaultCompanyLogo = "https://www.shutterstock.com/image-vector/image-icon-trendy-flat-style-600nw-643080895.jpg"

const maxGeminiOutputToken = 100

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

let _envKeysPromise = null;
function loadEnvKeys() {
  if (_envKeysPromise) return _envKeysPromise;

  _envKeysPromise = (async () => {
    try {
      const res = await fetch('/api/env');
      const data = await res.json();

      iv = data["ivKey"];
      ivGemini = data["ivKeyGemini"];
      password = data["passwordKey"];
      templateGeminiSearch = data["templateGeminiSearch"];
      templateGeminiSearchImage = data["templateGeminiSearchImage"];
    } catch (err) {
      _envKeysPromise = null; // allow a retry on the next call
      console.log(`Error: ${err}`);
    }
  })();

  return _envKeysPromise;
}

function bufferToBase64(buf) {
    return btoa(String.fromCharCode(...new Uint8Array(buf)));
}

function base64ToBuffer(base64) {
    return Uint8Array.from(atob(base64), c => c.charCodeAt(0));
}

async function getKeyFromPassword(password) {
    const keyMaterial = await crypto.subtle.importKey(
    "raw", textEncoder.encode(password),
    { name: "PBKDF2" }, false, ["deriveKey"]
    );

    return crypto.subtle.deriveKey(
    {
        name: "PBKDF2",
        salt: textEncoder.encode("somesalt"), // use a better salt in real use
        iterations: 100000,
        hash: "SHA-256"
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
    );
}

async function decryptString(ciphertextBase64, ivBase64, password) {
    const key = await getKeyFromPassword(password);
    const iv = base64ToBuffer(ivBase64);
    const ciphertext = base64ToBuffer(ciphertextBase64);

    const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv },
    key,
    ciphertext
    );

    return textDecoder.decode(decrypted);
}
