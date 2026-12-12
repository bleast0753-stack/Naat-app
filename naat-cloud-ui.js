// Keep controls on shared naats limited to their owner and delete owned rows in Supabase.
function protectSharedNaatControls() {
  if (!cloudUser || !naats) return;
  const heading = document.querySelector('.detail-sheet h1');
  if (!heading) return;
  const naat = naats.find(item => item.title === heading.textContent);
  if (naat && naat.owner_id !== cloudUser.id) {
    document.querySelector('#edit')?.remove();
    document.querySelector('#delete')?.remove();
  }
}

document.addEventListener('click', event => {
  if (event.target.id !== 'delete' || !cloud || !cloudUser) return;
  const heading = document.querySelector('.detail-sheet h1');
  const naat = naats.find(item => item.title === heading?.textContent);
  if (!naat || naat.owner_id !== cloudUser.id) return;
  const id = naat.id;
  setTimeout(async () => {
    if (naats.some(item => item.id === id)) return;
    const { error } = await cloud.from('naats').delete().eq('id', id).eq('owner_id', cloudUser.id);
    if (error) toast('Could not delete this naat from the shared library');
  }, 80);
}, true);

const priorRenderForAccess = render;
render = function (id) {
  priorRenderForAccess(id);
  protectSharedNaatControls();
};
