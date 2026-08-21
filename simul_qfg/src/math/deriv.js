/**
 * Derivadas parciais numéricas das equações de projeção.
 *
 * Todas as quantidades fundamentais de Gauss do plano (E', F', G') dependem
 * apenas das derivadas ∂x/∂φ, ∂y/∂φ, ∂x/∂λ e ∂y/∂λ. Calculando-as por
 * diferenças finitas, o motor do simulador fica agnóstico à projeção: basta
 * fornecer as equações diretas x = x(φ,λ) e y = y(φ,λ).
 *
 * Usa diferenças centrais com extrapolação de Richardson:
 *
 *     D(h) = [f(x+h) − f(x−h)] / 2h            erro O(h²)
 *     D*   = [4·D(h/2) − D(h)] / 3             erro O(h⁴)
 *
 * Com passo base de 1e-4 rad (≈ 640 m sobre a superfície) o erro relativo fica
 * na ordem de 1e-12 — o mínimo da soma entre erro de truncamento (O(h⁴)) e erro
 * de arredondamento (O(ε/h)), verificado experimentalmente contra derivadas
 * analíticas.
 */

/** Passo base, em radianos. */
export const PASSO_PADRAO = 1e-4;

/**
 * Derivadas parciais de uma função vetorial fn(φ, λ) → {x, y}.
 * Retorna { xPhi, yPhi, xLam, yLam }.
 */
export function jacobianoNumerico(fn, phi, lam, passo = PASSO_PADRAO) {
  const h = passo;
  const dPhi = richardson2D((t) => fn(t, lam), phi, h);
  const dLam = richardson2D((t) => fn(phi, t), lam, h);
  return { xPhi: dPhi.x, yPhi: dPhi.y, xLam: dLam.x, yLam: dLam.y };
}

/** Extrapolação de Richardson sobre diferenças centrais, para saída {x, y}. */
function richardson2D(fn, t, h) {
  const grosso = central2D(fn, t, h);
  const fino = central2D(fn, t, h / 2);
  return {
    x: (4 * fino.x - grosso.x) / 3,
    y: (4 * fino.y - grosso.y) / 3,
  };
}

function central2D(fn, t, h) {
  const mais = fn(t + h);
  const menos = fn(t - h);
  return {
    x: (mais.x - menos.x) / (2 * h),
    y: (mais.y - menos.y) / (2 * h),
  };
}

/** Derivada central simples de uma função escalar (usada nos gráficos). */
export function derivadaEscalar(fn, t, h = PASSO_PADRAO) {
  return (fn(t + h) - fn(t - h)) / (2 * h);
}
