// Serveur MCP en HTTP (Streamable HTTP, JSON-RPC 2.0) branché sur l'API de l'appli.
// Défi « IA qu'à demander ».
// propriétaire : Jules, rôle R6 (tâches R6-01 à R6-04)
//
// STUB posé par les fondations : répond 501 tant que R6-01 n'est pas fait.
// Le serveur principal (app/server.js) route déjà /mcp ici : rien d'autre à brancher.

'use strict';
module.exports = async function mcp(req, res) {
  res.writeHead(501, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32601, message: 'Serveur MCP pas encore implémenté (tâche R6-01).' } }));
};
