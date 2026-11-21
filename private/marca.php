<?php
/* Marca por dominio (18/11/2026). O mesmo codigo atende gamblenumbers.com e s4f3bank.com/.us;
 * so' o nome visivel muda. Dominio desconhecido = GambleNumbers. Nao mexe em nomes tecnicos
 * (carteiras RPC, usuario do banco, chaves gn_*). */
declare(strict_types=1);

function gn_marca_s4f3(): bool {
    $h = strtolower((string)preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? '')));
    return (bool)preg_match('/(^|\.)s4f3bank\.(com|us)$/', $h);
}
function gn_marca_nome(): string { return gn_marca_s4f3() ? 'S4F3BANK' : 'GambleNumbers'; }
function gn_marca_txt(string $s): string {
    return gn_marca_s4f3() ? (string)preg_replace('/GAMBLE ?NUMBERS/i', 'S4F3BANK', $s) : $s;
}
