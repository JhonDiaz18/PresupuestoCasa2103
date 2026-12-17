"""
Genera los íconos de la app (PWA, iPhone y favicon) a partir de un dibujo simple:
una casa blanca con un signo $ sobre fondo verde azulado (#0f766e).

Uso (desde la raíz del proyecto):  python scripts/generar-iconos.py
Necesita Pillow (pip install pillow) y la fuente Arial Bold de Windows.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
FONDO = (15, 118, 110, 255)  # teal-700, igual que theme_color
BLANCO = (255, 255, 255, 255)
FUENTE = "C:/Windows/Fonts/arialbd.ttf"
BASE = 1024  # se dibuja grande y se reduce, para que los bordes queden suaves


def dibujar(escala_contenido: float, redondeado: bool) -> Image.Image:
    """Ícono de BASE×BASE. escala_contenido: qué tanto del lado ocupa la casa."""
    img = Image.new("RGBA", (BASE, BASE), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    radio = int(BASE * 0.22) if redondeado else 0
    d.rounded_rectangle((0, 0, BASE - 1, BASE - 1), radius=radio, fill=FONDO)

    lado = BASE * escala_contenido
    x0 = (BASE - lado) / 2
    y0 = (BASE - lado) / 2 + lado * 0.02

    def p(fx: float, fy: float) -> tuple[float, float]:
        return (x0 + fx * lado, y0 + fy * lado)

    # Techo y cuerpo de la casa
    d.polygon([p(0.5, 0.02), p(1.0, 0.46), p(0.0, 0.46)], fill=BLANCO)
    d.rounded_rectangle((*p(0.14, 0.40), *p(0.86, 0.98)), radius=int(lado * 0.06), fill=BLANCO)

    # Signo $ en el centro del cuerpo
    fuente = ImageFont.truetype(FUENTE, int(lado * 0.50))
    cx, cy = p(0.5, 0.70)
    d.text((cx, cy), "$", font=fuente, fill=FONDO, anchor="mm")
    return img


def guardar(img: Image.Image, tam: int, ruta: Path) -> None:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    img.resize((tam, tam), Image.LANCZOS).save(ruta, optimize=True)
    print("creado", ruta.relative_to(RAIZ))


def main() -> None:
    normal = dibujar(0.62, redondeado=True)  # "any": esquinas redondeadas
    lleno = dibujar(0.62, redondeado=False)  # iPhone redondea solo; sin transparencia
    maskable = dibujar(0.50, redondeado=False)  # Android recorta: contenido en la zona segura

    guardar(normal, 192, RAIZ / "public/icons/icon-192.png")
    guardar(normal, 512, RAIZ / "public/icons/icon-512.png")
    guardar(maskable, 512, RAIZ / "public/icons/icon-maskable-512.png")
    guardar(lleno, 180, RAIZ / "src/app/apple-icon.png")

    favicon = RAIZ / "src/app/favicon.ico"
    normal.resize((256, 256), Image.LANCZOS).save(
        favicon, sizes=[(16, 16), (32, 32), (48, 48), (64, 64)]
    )
    print("creado", favicon.relative_to(RAIZ))


if __name__ == "__main__":
    main()
