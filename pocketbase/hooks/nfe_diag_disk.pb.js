/**
 * DIAGNÓSTICO DE DISCO DOS HOOKS NFe (temporário, 0.0.387)
 *
 * Prova no boot, via logs, o que o deployer ENTREGOU ao disco do runtime:
 * lista pocketbase hooks dirs, e para os arquivos-chave (nfe_transmit_route_v2,
 * pkcs12, nfe_emitter_route) grava tamanho real + primeiros/últimos bytes em
 * hex. Cauda truncada ⇒ deployer cortou o arquivo (causa do 404 da rota
 * /backend/v1/nfe/transmit pós-0.0.386: arquivo de 109KB não chegou inteiro).
 *
 * Este arquivo NÃO registra rota e NÃO lança — qualquer falha vira console.log.
 */

;(function () {
  var ALVOS = [
    'nfe_transmit_route_v2.pb.js',
    'nfe_emitter_route.pb.js',
    'pkcs12.pb.js',
    'p12certlib.pb.js',
  ]
  var DIRS = ['pb_hooks', 'pocketbase/hooks', './pb_hooks', '../pb_hooks', 'hooks']

  function hexOf(bytes, from, to) {
    var s = ''
    var a = from < 0 ? bytes.length + from : from
    var b = to < 0 ? bytes.length + to : to
    if (a < 0) a = 0
    if (b > bytes.length) b = bytes.length
    for (var i = a; i < b; i++) s += ('0' + (bytes[i] & 0xff).toString(16)).slice(-2)
    return s
  }

  function bytesOf(raw) {
    if (raw == null) return null
    if (typeof raw === 'string') {
      var out = new Array(raw.length)
      for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i) & 0xff
      return out
    }
    if (typeof raw.length === 'number') return raw
    return null
  }

  function examina(dir, nome) {
    var path = dir + '/' + nome
    var raw = null
    try {
      raw = $os.readFile(path)
    } catch (errRead) {
      try {
        raw = $os.readFile('./' + path)
      } catch (errRead2) {
        return { path: path, erro: String(errRead).slice(0, 80) }
      }
    }
    var bytes = bytesOf(raw)
    if (!bytes) return { path: path, erro: 'bytes ilegíveis (' + typeof raw + ')' }
    var tailAscii = ''
    for (var k = Math.max(0, bytes.length - 12); k < bytes.length; k++) {
      var c = bytes[k] & 0xff
      tailAscii += c >= 32 && c < 127 ? String.fromCharCode(c) : '?'
    }
    return {
      path: path,
      bytes: bytes.length,
      head_hex: hexOf(bytes, 0, 8),
      tail_hex: hexOf(bytes, -8, bytes.length),
      tail_ascii: tailAscii,
    }
  }

  try {
    for (var d = 0; d < DIRS.length; d++) {
      var dir = DIRS[d]
      var list = null
      try {
        list = $os.listdir(dir)
      } catch (errList) {
        try {
          list = $os.listdir('./' + dir)
        } catch (errList2) {
          continue
        }
      }
      var nomes = []
      try {
        for (var li = 0; li < list.length; li++) nomes.push(String(list[li]))
      } catch (_) {
        nomes = [String(list)]
      }
      console.log(
        '[nfehookdisk] dir=' + dir + ' arquivos=' + nomes.length + ' :: ' + nomes.join(','),
      )
      for (var a = 0; a < ALVOS.length; a++) {
        var r = examina(dir, ALVOS[a])
        if (r.erro) {
          console.log('[nfehookdisk] ' + r.path + ' :: ' + r.erro)
        } else {
          console.log(
            '[nfehookdisk] ' +
              r.path +
              ' bytes=' +
              r.bytes +
              ' head=' +
              r.head_hex +
              ' tail=' +
              r.tail_hex +
              ' tail_ascii="' +
              r.tail_ascii +
              '"',
          )
        }
      }
      // Um diretório válido já basta — não varre os demais.
      return
    }
    console.log('[nfehookdisk] NENHUM diretório de hooks encontrado: ' + DIRS.join(', '))
  } catch (errFatal) {
    console.log('[nfehookdisk] falha geral: ' + String(errFatal))
  }
})()
