// These small entry pages all lead to the same game and local save.
// The editable project and desktop kit use different filenames.
export function shortcuts(game) {
  const content = {}
  for (const [name, hash] of [
    ['Start small', 'start'],
    ['Watch aquarium', 'watch'],
    ['Lantern Cove', 'lantern'],
    ['Willow Pond', 'pond'],
    ['Sunroom', 'room']
  ]) {
    content[name + '.html'] = Buffer.from(`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Coral Haven · ${name}</title>
<meta name="theme-color" content="#183139">
<meta http-equiv="refresh" content="0; url=${game}#${hash}">
<body style="background:#10242e;color:#fff6d6;font:20px sans-serif;padding:6vw">
<a href="${game}#${hash}" style="color:inherit">${name}</a>
<p>Keep this shortcut next to ${game}.</p>
</body></html>`)
  }
  return content
}
