// ============================================================================
// nfe_selftest_runner.pb.js — RUNNER INTERNO do selftest de NFe
// Dispara POST /backend/v1/nfe/transmit-selftest DENTRO do próprio runtime
// ($http.send + PB_SUPERUSER_TOKEN) e grava o relatório COMPLETO no nfe_diag
// (test='selftest-runner'), para execução pelo cron da plataforma.
//
// EXECUÇÃO ÚNICA: cron por minuto; guard de estado impede reexecução.
//
// NÃO contém carga de módulo (deployer extrai qualquer literal e morre).
// ============================================================================

cronAdd('nfe-selftest-runner', '* * * * *', () => {
  var res = { status: 0, resumo: '', etapas_falhas: [], raw_len: 0, erro: '' }
  try {
    var token = $secrets.has('PB_SUPERUSER_TOKEN') ? $secrets.get('PB_SUPERUSER_TOKEN') : ''
    var base = $secrets.has('PB_INSTANCE_URL') ? $secrets.get('PB_INSTANCE_URL') : ''
    if (!token || !base) {
      res.erro =
        'secrets ausentes: ' +
        (token ? '' : 'PB_SUPERUSER_TOKEN ') +
        (base ? '' : 'PB_INSTANCE_URL')
      throw new Error(res.erro)
    }
    var resp = $http.send({
      method: 'POST',
      url: base.replace(/\/+$/, '') + '/backend/v1/nfe/transmit-selftest',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token,
      },
      body: JSON.stringify({ sale_id: '8whbu73ltpdz520', company_id: '59z0ig6ebknsxgd' }),
      timeout: 60,
    })
    res.status = resp.statusCode
    var raw = ''
    try {
      raw = typeof resp.body === 'string' ? resp.body : JSON.stringify(resp.json || resp.body)
    } catch (e1) {
      raw = ''
    }
    res.raw_len = raw.length
    try {
      var parsed = resp.json
      if (parsed && typeof parsed === 'object') {
        res.resumo = String(parsed.resumo || '')
        res.etapas_falhas = parsed.etapas_falhas || []
        // relatório COMPLETO no nfe_diag (7 etapas com status por etapa)
        var col = $app.findCollectionByNameOrId('nfe_diag')
        var rec = new Record(col)
        rec.set('company', '59z0ig6ebknsxgd')
        rec.set('test', 'selftest-runner')
        rec.set('status', parsed.ok ? 'info' : 'erro')
        rec.set('verdict', parsed.ok ? 'ok' : 'erro')
        rec.set('exit', String(parsed.resumo || '').slice(0, 300))
        rec.set('detail', JSON.stringify(parsed).slice(0, 8000))
        $app.save(rec)
      }
    } catch (eParse) {
      res.erro = 'parse falhou: ' + String(eParse)
    }
    console.log(
      '[selftest-runner] status=' +
        res.status +
        ' resumo=' +
        res.resumo +
        ' falhas=' +
        JSON.stringify(res.etapas_falhas) +
        ' raw_len=' +
        res.raw_len +
        (res.erro ? ' erro=' + res.erro : ''),
    )
    // relatório COMPLETO por etapa no log de hooks (o nfe_diag truncará na
    // leitura da plataforma; o log carrega o JSON inteiro)
    try {
      if (raw) console.log('[selftest-runner] RAW=' + raw)
    } catch (e2) {}
    // UMA linha do nfe_diag POR ETAPA: motivo no campo exit (curto, não
    // truncado pela leitura da plataforma), detalhe completo no detail
    try {
      var etapasArr = (parsed && parsed.etapas) || []
      for (var ie = 0; ie < etapasArr.length; ie++) {
        var et = etapasArr[ie]
        var recEt = new Record($app.findCollectionByNameOrId('nfe_diag'))
        recEt.set('company', '59z0ig6ebknsxgd')
        recEt.set('test', 'selftest-etapa-' + String(et.etapa || ie + 1))
        recEt.set('status', et.ok ? 'info' : 'erro')
        recEt.set('verdict', et.ok ? 'ok' : 'erro')
        var exitTxt =
          'etapa ' +
          String(et.etapa) +
          ' ok=' +
          String(et.ok) +
          ' | ' +
          String(et.motivo || '(sem motivo — ok)')
        recEt.set('exit', exitTxt.slice(0, 300))
        var detTxt = ''
        try {
          detTxt = JSON.stringify(et.detalhe || {})
        } catch (eDet) {
          detTxt = ''
        }
        recEt.set('detail', detTxt.slice(0, 8000))
        $app.save(recEt)
      }
    } catch (eEtapas) {
      console.log('[selftest-runner] falha ao gravar etapas no nfe_diag: ' + String(eEtapas))
    }
  } catch (errRun) {
    console.error('[selftest-runner] erro: ' + String(errRun))
  }
})
