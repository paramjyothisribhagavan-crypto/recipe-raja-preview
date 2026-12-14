// Public runtime config (safe to publish: the publishable key only allows what RLS permits).
window.RR_CONFIG = {
  supabaseUrl: "https://vpmotdoywcvizvvwyuny.supabase.co",
  supabaseKey: "sb_publishable_W1L18LzcFcUwFXFL7ThB9g_qki1G4-c",
  // Editions are managed in the admin dashboard (table: editions). This is the offline fallback.
  editions: [
    { year: 2027, n: 1, status: "announced" }, { year: 2028, n: 2 }, { year: 2029, n: 3 }, { year: 2030, n: 4 },
    { year: 2031, n: 5 }, { year: 2032, n: 6 }, { year: 2033, n: 7 }, { year: 2034, n: 8 }, { year: 2035, n: 9 }, { year: 2036, n: 10 }
  ]
};
