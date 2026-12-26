import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

// clip: o aviso escondido abaixo da tela não pode rolar a página ao receber o foco
const NO_PAGE_SCROLL = "html, body { overflow: clip !important; }";

// anel azul com vão branco: aparece sobre branco e sobre azul. Os campos têm o próprio
const FOCUS = `
:focus-visible:not(input):not(textarea):not(h1):not(h2) { outline: 2px solid #2563EB; outline-offset: 2px; box-shadow: 0 0 0 2px #ffffff !important; }
input:focus-visible, textarea:focus-visible { outline: none; }
/* só recebem o foco por código, para o leitor de tela; o Tab não passa por eles */
h1:focus, h2:focus { outline: none; }
`;

// 3:1 sobre branco
const SCROLLBAR = `
:root { scrollbar-color: #64748B transparent; }
* { scrollbar-width: thin; }
`;

// a entrada das telas na web (utils/motion, pageEnter)
const ENTER = `
@keyframes rise { from { opacity: 0; transform: translateY(20px); } }
@keyframes side { from { opacity: 0; transform: translateX(-24px); } }
@keyframes drop { from { opacity: 0; transform: translateY(-28px); } }
@keyframes pin { from { transform: scale(0.7); } }
@keyframes fade { from { opacity: 0; } }
[data-enter] { animation: 260ms cubic-bezier(0.16, 1, 0.3, 1) backwards; }
[data-enter="fade"] { animation-name: fade; }
[data-enter="rise"] { animation-name: rise; }
[data-enter="side"] { animation-name: side; }
[data-enter="drop"] { animation-name: drop; animation-duration: 420ms; }
[data-enter="pin"] { animation-name: pin; transform-origin: bottom; }
@media (prefers-reduced-motion: reduce) {
    [data-enter] { animation-name: fade; }
    [data-enter="pin"] { animation-name: none; }
}
`;

// a troca de aba na web (utils/tabTransition): a tela desliza, a navegação fica parada
const SLIDE = `
@keyframes slide-out { to { opacity: 0; transform: translateX(calc(var(--slide) * -64px)); } }
@keyframes slide-in { from { opacity: 0; transform: translateX(calc(var(--slide) * 64px)); } }
[data-slide="next"] { --slide: 1; }
[data-slide="previous"] { --slide: -1; }
[data-slide] [data-slides="scene"] { view-transition-name: scene; }
[data-slide] [data-slides="bar"] { view-transition-name: bar; }
::view-transition-old(root), ::view-transition-old(bar) { display: none; }
::view-transition-new(root), ::view-transition-new(bar) { animation: none; }
::view-transition-old(scene) { animation: 160ms ease-in both slide-out; }
::view-transition-new(scene) { animation: 360ms cubic-bezier(0.16, 1, 0.3, 1) 60ms both slide-in; }
`;

/** Página que envolve o app na web. */
export default function Root({ children }: PropsWithChildren) {
    return (
        <html lang="pt-BR">
            <head>
                <meta charSet="utf-8" />
                <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
                <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
                <meta name="description" content="Encontre serviços perto de você e marque seu horário pelo NextServ." />
                <meta name="theme-color" content="#2563EB" />
                <ScrollViewStyleReset />
                <style dangerouslySetInnerHTML={{ __html: NO_PAGE_SCROLL + FOCUS + SCROLLBAR + ENTER + SLIDE }} />
            </head>
            <body>{children}</body>
        </html>
    );
}
