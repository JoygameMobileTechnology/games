// Build 7 (cbea2ea) runs in its own document. Keep tests on their own
// storage namespace when following the comparison link.
{
  const link = document.getElementById('edition')
  link.search = location.search
  link.addEventListener('click', (event) => {
    if (!document.querySelector('.intermission')) return
    const message =
      P.lang === 'Türkçe'
        ? 'Sürüm değiştirince bu maç kapanacak. Devam edilsin mi?'
        : 'Switching versions will leave this match. Continue?'
    if (!confirm(message)) event.preventDefault()
  })
}
