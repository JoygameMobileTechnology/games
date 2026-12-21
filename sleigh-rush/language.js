// Authored menu and gameplay labels. Untranslated copy falls back to English.
const uiLanguages = ['Türkçe', 'Deutsch', 'Español', 'Français']
const uiCopy = {
  'Rotate the toy to expose a color': [
    'Renkleri görmek için çevir',
    'Spielzeug drehen',
    'Gira el juguete',
    'Tourne le jouet',
  ],
  'No open matches': ['Uygun renk yok', 'Kein Treffer', 'Sin parejas', 'Aucune cible'],
  'Skip to Retry': ['Yeniden dene', 'Erneut versuchen', 'Reintentar', 'Réessayer'],
  'Revive options': ['Devam seçenekleri', 'Weiterspielen', 'Continuar', 'Continuer'],
  'No Magnets left': ['Mıknatıs kalmadı', 'Keine Magnete', 'Sin imanes', 'Aucun aimant'],
  Settings: ['Ayarlar', 'Einstellungen', 'Ajustes', 'Réglages'],
  'Customer Care': ['Destek', 'Kundendienst', 'Atención al cliente', 'Assistance'],
  Terms: ['Koşullar', 'Bedingungen', 'Términos', 'Conditions'],
  Privacy: ['Gizlilik', 'Datenschutz', 'Privacidad', 'Confidentialité'],
  Language: ['Dil', 'Sprache', 'Idioma', 'Langue'],
  Level: ['Bölüm', 'Level', 'Nivel', 'Niveau'],
  Home: ['Ana Menü', 'Startseite', 'Inicio', 'Accueil'],
  Play: ['Oyna', 'Spielen', 'Jugar', 'Jouer'],
  Retry: ['Tekrar', 'Nochmal', 'Reintentar', 'Réessayer'],
  Continue: ['Devam', 'Weiter', 'Continuar', 'Continuer'],
  Quit: ['Çık', 'Verlassen', 'Salir', 'Quitter'],
  'Level Failed': ['Bölüm başarısız', 'Nicht geschafft', 'Nivel fallido', 'Niveau échoué'],
  'Out of Space': ['Yer kalmadı', 'Kein Platz', 'Sin espacio', 'Plus de place'],
  'One more try?': ['Bir kez daha?', 'Noch einmal?', '¿Otra vez?', 'Encore une fois ?'],
  'Full Power': ['Tam Güç', 'Volle Kraft', 'Máxima potencia', 'Pleine puissance'],
  Campaign: ['Hikâye', 'Kampagne', 'Campaña', 'Campagne'],
  Profile: ['Profil', 'Profil', 'Perfil', 'Profil'],
  'Edit Profile': ['Profili Düzenle', 'Profil bearbeiten', 'Editar perfil', 'Modifier le profil'],
  Name: ['İsim', 'Name', 'Nombre', 'Nom'],
  Badge: ['Rozet', 'Abzeichen', 'Insignia', 'Badge'],
  Frame: ['Çerçeve', 'Rahmen', 'Marco', 'Cadre'],
  Style: ['Stil', 'Stil', 'Estilo', 'Style'],
  Save: ['Kaydet', 'Speichern', 'Guardar', 'Enregistrer'],
  Apply: ['Uygula', 'Übernehmen', 'Aplicar', 'Appliquer'],
  Stats: ['İstatistikler', 'Statistik', 'Estadísticas', 'Statistiques'],
  Shop: ['Mağaza', 'Shop', 'Tienda', 'Boutique'],
  Leaderboard: ['Sıralama', 'Rangliste', 'Clasificación', 'Classement'],
  Teams: ['Takımlar', 'Teams', 'Equipos', 'Équipes'],
  Clan: ['Klan', 'Clan', 'Clan', 'Clan'],
  Collection: ['Koleksiyon', 'Sammlung', 'Colección', 'Collection'],
  Collections: ['Koleksiyon', 'Sammlungen', 'Colecciones', 'Collections'],
  Lives: ['Canlar', 'Leben', 'Vidas', 'Vies'],
  Gold: ['Altın', 'Gold', 'Oro', 'Or'],
  Rewards: ['Ödüller', 'Belohnungen', 'Premios', 'Récompenses'],
  Claim: ['Al', 'Abholen', 'Recoger', 'Récupérer'],
  Free: ['Ücretsiz', 'Gratis', 'Gratis', 'Gratuit'],
  'No Ads': ['Reklamsız', 'Werbefrei', 'Sin anuncios', 'Sans pub'],
  'Tap to claim': ['Almak için dokun', 'Zum Abholen tippen', 'Toca para recoger', 'Toucher pour obtenir'],
  'Tap to continue': [
    'Devam etmek için dokun',
    'Zum Fortfahren tippen',
    'Toca para continuar',
    'Toucher pour continuer',
  ],
  'Choose a spool': ['Bir makara seç', 'Spule auswählen', 'Elige un carrete', 'Choisis une bobine'],
  'Tap a color to collect': [
    'Toplamak için renge dokun',
    'Farbe antippen',
    'Toca un color',
    'Touche une couleur',
  ],
  'Finding a match…': ['Eş aranıyor…', 'Suche läuft…', 'Buscando…', 'Recherche…'],
  'No free slots': ['Boş yer yok', 'Kein Platz frei', 'Sin espacio libre', 'Aucune place libre'],
  'Tap a spool': ['Makaraya dokun', 'Tippe auf eine Spule', 'Toca un carrete', 'Touche une bobine'],
  'to wrap gifts for Santa!': [
    've hediyeleri paketle!',
    'und verpacke Geschenke!',
    'para envolver regalos.',
    'pour emballer les cadeaux !',
  ],
  Swipe: ['Kaydır', 'Wische', 'Desliza', 'Glisse'],
  'vertically to turn the model and reach every side!': [
    've tüm yüzleri görmek için modeli döndür!',
    'nach oben oder unten, um die Figur zu drehen!',
    'hacia arriba o abajo para girar la figura.',
    'vers le haut ou le bas pour tourner la figurine !',
  ],
}
function localLabel(s) {
  const i = uiLanguages.indexOf(P.lang)
  const [key, suffix] = s.match(/^Level (\d+)$/) ? ['Level', s.slice(5)] : [s, '']
  return (uiCopy[key]?.[i] || key) + suffix
}
function localize(root) {
  if (!uiLanguages.includes(P.lang)) return
  const text = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node; (node = text.nextNode());) {
    if (node.parentElement.closest('.profileName,#labels,#fireworks')) continue
    const original = node.data.trim()
    const label = localLabel(original)
    if (label !== original) node.data = node.data.replace(original, label)
  }
}
