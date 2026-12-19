// Liga os botões de câmera e galeria e devolve o arquivo escolhido.
export function initCapture(onImage) {
  const btnCamera = document.getElementById('btnCamera');
  const btnGallery = document.getElementById('btnGallery');
  const fileCamera = document.getElementById('fileCamera');
  const fileGallery = document.getElementById('fileGallery');

  btnCamera.addEventListener('click', () => fileCamera.click());
  btnGallery.addEventListener('click', () => fileGallery.click());

  const handle = (input) => {
    const file = input.files && input.files[0];
    if (file) onImage(file);
    input.value = '';
  };

  fileCamera.addEventListener('change', () => handle(fileCamera));
  fileGallery.addEventListener('change', () => handle(fileGallery));
}
