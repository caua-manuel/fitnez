export function formatarRepeticoes(repeticoes: string): string {
 return repeticoes.replace(/^(\d+)\s*[-–—]\s*(\d+)/, '$1 a $2');
}
