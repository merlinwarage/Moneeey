/* Moneeey – Bootstrap (must load last) */
section("dashboard");
load().catch((err) => { console.error(err); alert(`Az adatok betöltése nem sikerült: ${err.message}`); });
