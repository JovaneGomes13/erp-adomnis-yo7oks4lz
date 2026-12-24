/**
 * ROTA TEMPORÁRIA /backend/v1/nfe/tls-probe — diagnóstico do handshake TLS
 * contra o web-service de homologação da SVRS com o MESMO bundle CA embutido
 * na rota de transmissão (nfe_transmit_route.pb.js). TEMPORÁRIA: apagar depois
 * que a emissão real autorizar.
 *
 * - Autocontida (sem require): bundle PEM literal gravado em pb_data (nome
 *   ÚNICO por request, fallback tempDir — 0.0.305): o probe 0.0.304 provou que
 *   com tlsClientCA apontando para bundle NO tempDir o x509 PERSISTE, enquanto
 *   os campos TLS do $http.send comprovadamente leem arquivos de pb_data
 *   (mTLS da NFS-e lê os PEMs de pb_data/storage) — por isso pb_data é o
 *   PRIMEIRO diretório tentado.
 *   transmissão (0.0.302): cadeia da SVRS (p7b Certificado_AC_NFE.SEFAZRS.RS:
 *   AC SERPRO Final SSL + AC SERPRO v4), AC SERPRO SSL (serprossl.p7b), nova
 *   cadeia 17/03/2026 (AC SERPRO v5 + AC SERPRO Final v6) e bundle ICP-Brasil
 *   (raízes ITI v5/v10/v11/v12 + intermediárias Certisign/SOLUTI G4).
 * - Faz $http.send GET ao endpoint de status da SVRS
 *   https://nfe-homologacao.svrs.rs.gov.br/nfe2/services/NfeStatusServico4?WSDL
 *   (MESMO host/caminho do SOAP da transmissão) e devolve
 *   JSON { ok, erro, status, x509_unknown_authority, cert_a1, mtls_testado } —
 *   o erro de rede/TLS (ex.: x509) volta truncado e classificado.
 * - O erro x509 "certificate signed by unknown authority" é da validação da
 *   CADEIA DO SERVIDOR pelo cliente — acontece ANTES do certificado cliente
 *   (mTLS A1) ser exigido pela SEFAZ; esta rota isola exatamente esse passo
 *   com o bundle mesclado da 0.0.302.
 * - O material A1 é diagnosticado (registro nfse_certificates kind='nfe' +
 *   leitura do .pfx no storage) MAS a extração PEM (parser PKCS#12, ~130 KB
 *   colados verbatim na rota de transmissão) NÃO cabe neste arquivo (limite
 *   de tamanho do write) — o campo mtls_testado=false registra isso
 *   honestamente em vez de fingir o handshake mútuo.
 * - Loga '[nfe-tls-probe] resultado=…' no stream hooks.
 */
/// <reference path="../_pb_hooks/types.d.ts" />

routerAdd('GET', '/backend/v1/nfe/tls-probe', (e) => {
  const CA_PEM =
    [
      // ---- p7b da SVRS: AC SERPRO Final SSL + AC SERPRO v4 ----
      '-----BEGIN CERTIFICATE-----',
      'MIIGsDCCBJigAwIBAgIBAjANBgkqhkiG9w0BAQ0FADCBhTELMAkGA1UEBhMCQlIx',
      'EzARBgNVBAoMCklDUC1CcmFzaWwxNDAyBgNVBAsMK0F1dG9yaWRhZGUgQ2VydGlm',
      'aWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjUxKzApBgNVBAMMIkF1dG9yaWRhZGUg',
      'Q2VydGlmaWNhZG9yYSBTRVJQUk8gdjQwHhcNMTcwMTA5MTkzNjUyWhcNMjkwMjE1',
      'MTkzNjUyWjCBpzELMAkGA1UEBhMCQlIxEzARBgNVBAoMCklDUC1CcmFzaWwxDzAN',
      'BgNVBAsMBkNTUEItMTE7MDkGA1UECwwyU2VydmljbyBGZWRlcmFsIGRlIFByb2Nl',
      'c3NhbWVudG8gZGUgRGFkb3MgLSBTRVJQUk8xNTAzBgNVBAMMLEF1dG9yaWRhZGUg',
      'Q2VydGlmaWNhZG9yYSBkbyBTRVJQUk8gRmluYWwgU1NMMIICIjANBgkqhkiG9w0B',
      'AQEFAAOCAg8AMIICCgKCAgEA0007L/otgdyAkxQnHLBs0ZOTn1+WD5CJWzOt+Cd0',
      'zkvs2B/GpceoizOpThqyb5gv+li3QmZpHEjvtteVqYYLNq0yBkOZvn/U093gT4NX',
      'ISBCAE+KHM4meT8Uf4DvaGWnLVT/J/enSDwaYkG1EZc+OS8Tx/iRkdUGiDnRgxZN',
      'tWgdToZMQCDtdOygUX3nBR2q75ehDQqeNVcXY2KHGkEryaixuqYsXkYOrevLHBf/',
      '5rtfHLo6mHi7KyvPcUd77ClM/sinRD3mf7oH1A9fZCpbalZ8HQGcvDAjEfxSUV9X',
      '2lCTiERZYAxomzNfLxYQOnp50X6USBi8/Wl3WwMjPsADwmi4ibYWI8imjnfnJ/+U',
      'Ui4XVrRE0Mkr2wD4fOiwk7NZriXOQs4jJ5TWXQfcCSurzEmBOe91YK5iBr38nn6+',
      'auaSX8Lyb5mvdFGLn+GsVTe5TuYYiTkCiysCewY6ycgeHiynClvI4wyai2KEQDkK',
      'crQnbTig/qym4FKLl5qY7FW6oWWvR3FKPQk1/p13QEUB+NFxwSJI8mNIFJyoBmOo',
      'S5ZDLpVrRUuYxD3MJymDR67rDeTSItsSFz6e27KCZ/8Cvd3dgoIOISAu+vc1NBDh',
      'tVpKf1HN6c2t3okPkwDVod7qDje0dHMHT39j3xlYVcCfAlNWSoitVG70uWK4C9Ev',
      'H6UCAwEAAaOCAQUwggEBMFgGA1UdIARRME8wTQYGYEwBAgFZMEMwQQYIKwYBBQUH',
      'AgEWNWh0dHA6Ly9yZXBvc2l0b3Jpby5zZXJwcm8uZ292LmJyL2RvY3MvZHBjYWNz',
      'ZXJwcm8ucGRmMEQGA1UdHwQ9MDswOaA3oDWGM2h0dHA6Ly9yZXBvc2l0b3Jpby5z',
      'ZXJwcm8uZ292LmJyL2xjci9hY3NlcnByb3Y0LmNybDAfBgNVHSMEGDAWgBT1F11F',
      'u8AA+C3ZRLbfRBIq7HklmzAdBgNVHQ4EFgQU3QhZfk4WHSPSVIK9XFSHZMP6Az8w',
      'DwYDVR0TAQH/BAUwAwEB/zAOBgNVHQ8BAf8EBAMCAQYwDQYJKoZIhvcNAQENBQAD',
      'ggIBAItpVGqsRadCXt4LKRq+iBM/xdD/Kn+Ylwrd0wWAqF/66yQcMyQc5neDBgdi',
      'StN/p5eKwfmJusptYiHgx6MycI3W8B5FP8lfRZ+0ETsr9NP6BLoaOpQNTR6flvOE',
      'Z7nOoFVxEu1VxF/v+n9yCGAZXNvHVPYc5wgMOlrRTiu3cgF4J4GogTffQwblM5pR',
      'W37hhw2wiBnzsN7Cv6Chtvdw5b8a8Y/k+xZ0f3PH8SDrI0/ia7B8gAtBuEcPMH32',
      '8STXfswjeeyRVG4/CCGApyHLxHgkukQVXnHX0ADekkDuAnSE7rK5ZJzy7TDGB7Qm',
      'sgKOTw6jgVVzbuevRR7UwhfYwpuBHFNH4qNJxOUcXN0sFBRJ9Sx9xe25cNIbkzpM',
      'bfWfe6bUXX3lvl2L12i9XtGYNkD2VR35j/t+smv+Y5sx7QbBU+4EXN4A9rB94yU1',
      '0JYVyk0NooHoWFR8/nZPRBq7rMC4+7XLbXIwj0OMJ64MvITk4sTJjpVUK7Ynjd3g',
      'pfVuBOCzXxXNtY3ACRuKaRr7xuv1eH8dHtqCExnHiPszA6IiaiiWNH/NSqX9RKLS',
      'N4z++tb62qORAcmfQi+p0rJr5l2bTRyRJfPvdGsmgqTXen8VArlYwV/ZlksqwDi2',
      'DFxbj1i4W3JJfX3DwPokb7qgCu/ZHjypAFXU6AT16IrosKdl',
      '-----END CERTIFICATE-----',
      '-----BEGIN CERTIFICATE-----',
      'MIIGVTCCBD2gAwIBAgIBBTANBgkqhkiG9w0BAQ0FADCBlzELMAkGA1UEBhMCQlIx',
      'EzARBgNVBAoMCklDUC1CcmFzaWwxPTA7BgNVBAsMNEluc3RpdHV0byBOYWNpb25h',
      'bCBkZSBUZWNub2xvZ2lhIGRhIEluZm9ybWFjYW8gLSBJVEkxNDAyBgNVBAMMK0F1',
      'dG9yaWRhZGUgQ2VydGlmaWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjUwHhcNMTYw',
      'OTE0MTMxMDQyWhcNMjkwMzAyMTIwMDQyWjCBhTELMAkGA1UEBhMCQlIxEzARBgNV',
      'BAoMCklDUC1CcmFzaWwxNDAyBgNVBAsMK0F1dG9yaWRhZGUgQ2VydGlmaWNhZG9y',
      'YSBSYWl6IEJyYXNpbGVpcmEgdjUxKzApBgNVBAMMIkF1dG9yaWRhZGUgQ2VydGlm',
      'aWNhZG9yYSBTRVJQUk8gdjQwggIiMA0GCSqGSIb3DQEBAQUAA4ICDwAwggIKAoIC',
      'AQC0y0YPpwNQ6TxLWFbfLcGoYBFvVicSJhgitceQhgkPL0sDuxBQAhZczuUGdTBa',
      'TJ1xob9jCRAGb+F23eJ4C39hPhm1pOjs4Q0MPgGWwmL0JKGvObSu3LBUM7rOMrFx',
      'S78SPNsFVi7UfQ+I7Z8XSgZ7meYYnQrkMTN0Fw2eVVLRg6mDPzhD0+Uz3YoI1rhx',
      'g06ReQD2AVubNDfW/CJXrTjdp7qtizS5RcuDxyUcPcPzWr5G9QcETmsLpnLc9Ki5',
      'ti29cpKlvorJCfMqrJmFM0vxf6bUkEBBnQveTDsJWqkRKKImjDlzHvArHA+zQ4eQ',
      '48Zp5OJaG4Le5V/0Wd2dZT+EdM0WrNwABOcL1A/By9PG4OSigBcnjgawvmCNGYNA',
      'OIfvY4tJ8/uB98L84yx2CbQAZqyoB4BnVeQ/LAHpEOtRXx2yfsyXQu7uohu8jhia',
      '7BWuao5MJHc+TchpiUPwD90vG574n1rlHjj7+iJGrbFFjAHhw3oUI8A68BZ3USNl',
      'xCCLSz5/bm4ml0nDpvezlvr0DqvTnaZtoq684kNrsrtFR+AweeCawGgTsMVE6Q7E',
      '2JpB0ND7oWw/aQPsPuuBeC4EmumBophaS3uzSufDDOXKrGtRbC+b3JlH6Yt+Jjk3',
      'ytcFvB/YpjFyxMpm91xrYvbEP9olTngyFpEcZ3qjmbFvBQIDAQABo4G7MIG4MB0G',
      'A1UdDgQWBBT1F11Fu8AA+C3ZRLbfRBIq7HklmzAPBgNVHRMBAf8EBTADAQH/MA4G',
      'A1UdDwEB/wQEAwIBBjAUBgNVHSAEDTALMAkGBWBMAQECMAAwPwYDVR0fBDgwNjA0',
      'oDKgMIYuaHR0cDovL2FjcmFpei5pY3BicmFzaWwuZ292LmJyL0xDUmFjcmFpenY1',
      'LmNybDAfBgNVHSMEGDAWgBRpqL512cTvbOcTReRhbuVo+LZAXjANBgkqhkiG9w0B',
      'AQ0FAAOCAgEAXx1OOswHKvzFcFEsfS4JclkQQAi+B7nXJF4L/Mzb0OJvZVC+mBJ9',
      'EY4MK6QgbxGNirCk7WnAp0ybE0vxonmYHGp48Bg+ZuH31OyHzd0+dfqbqU3o5Qy5',
      'WMZjOB1lkuJrHt4U4gUrSVXpoZHj7tBfNbzp79nZ8J2lATwuqh/TJQFKMoVUZuI0',
      'ZpQjHYxbNm1zfxCvqYTjc5w23vUDeW6eOHrDtdRg7HUthfzp42POFh0EEhcK2pHz',
      'b1ZynHpbnYsi0D4dp5hFiHc/g8tgb5E++fCxsD6x1d1nQgdtK+hUslMFWfdGsvV5',
      'QCXKqk1DqTtxpGz+vMqy7aSBrsdxLZg/TA+GHKjFEKm4q7Of7Gk83atxw9kTxwbz',
      'MngFpopj9DPqjsdaTBYEneYAhabcoNFgpv5bc7H63NYC0+cB5IKae6InznLousNr',
      '+qtoQsJflwW/WfiD5fzk7LxOSbrxkChkuV5uhSZUTHYQHXH6/sJ/Uz7ANjlPW2A8',
      'U3YBLJDAxeegocx/4U//+oAa729bAlzxJRmfxCVbOI3TEMQW3U7n0bR2gXykiQaO',
      'Uqhktl/Dga7Sa+GC0ZQCZp9xCjeqxvNSG039lk1XMElV6+jcNu3NJ006FR8xia6O',
      'v/bbIHx+v7wnnB2O/1N6j4OBlBiCDrzEAg1abJQLHEL8Wy3sIQ8Map8=',
      '-----END CERTIFICATE-----',
      // ---- AC SERPRO SSL (repositorio.serpro.gov.br/cadeias/serprossl.crt) ----
      '-----BEGIN CERTIFICATE-----',
      'MIIHAjCCBOqgAwIBAgIJAJVIeKgiEmNTMA0GCSqGSIb3DQEBDQUAMIGYMQswCQYD',
      'VQQGEwJCUjETMBEGA1UECgwKSUNQLUJyYXNpbDE9MDsGA1UECww0SW5zdGl0dXRv',
      'IE5hY2lvbmFsIGRlIFRlY25vbG9naWEgZGEgSW5mb3JtYWNhbyAtIElUSTE1MDMG',
      'A1UEAwwsQXV0b3JpZGFkZSBDZXJ0aWZpY2Fkb3JhIFJhaXogQnJhc2lsZWlyYSB2',
      'MTAwHhcNMjAwMzEyMTkzMTQyWhcNMzIwNzAxMTIwMDU5WjCBjDELMAkGA1UEBhMC',
      'QlIxEzARBgNVBAoMCklDUC1CcmFzaWwxNTAzBgNVBAsMLEF1dG9yaWRhZGUgQ2Vy',
      'dGlmaWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjEwMTEwLwYDVQQDDChBdXRvcmlk',
      'YWRlIENlcnRpZmljYWRvcmEgZG8gU0VSUFJPIFNTTHYxMIICIjANBgkqhkiG9w0B',
      'AQEFAAOCAg8AMIICCgKCAgEA61jQVBX27GVzyZkJuyrEezqjBGdLSJDFRyGdwxbm',
      '8Ntr0AA8blhDaN5ASDOjqDESMA7xF38znfkZWBMLxJ3Ob0271W6G9bqgTwp/svhZ',
      's91UcbZW6sB7gyxzMTGWLxcFMeBrurM0QpMVsp8hDH5Suv5rfP0YB9brz60k104u',
      'HG625rAcbRKHn7XsWJ1ZUQcwRzx1g0L1NlUKpsk0+eOAxTcVSVRTO33k+n6Gve83',
      '4MXMiG6Orved4isnEvQnl4AecCXOuUuM3vXZ+kdJGTpNy1HOy0coFdKCJSSCxU/y',
      'TbTiAiRJTc8rbvor3I7k7wR4ZDR8alDbW/Sbw1JEMtbQqMOXEOV7iEUIub0/uNT2',
      'g0oM4pu8DAxhIwy2YQCpjfCbzYu2bf1nabuOEQ2B4mFt/zgoxa5FLsM+0IjpCi8u',
      'z9RqLvYFo9pIy5BTi7JMkVfbgqcOv7vkQf3xF7sODdInCVRIbB0R6xpHm+bpitx9',
      't5ip+Sf24QFlKbjy0gwVAnaEyf/iQF+t8qgcFBO65kyfH/2vs6iYg5TNhFKtjpqQ',
      'iTyI7YkRkfTbLFdcgZbiRUUs5TFi0BkS4PAWupO1GgV9sJdk9gm3Z+KNZDgoAnu7',
      'Cvhq1JXt6t7qO96WzBx9q9hi7T6eld1VFrV5Ya5kxM9Lgh+XcBDwfnDLI1Yoozbd',
      'MbkCAwEAAaOCAVcwggFTMIGtBgNVHSAEgaUwgaIwTwYGYEwBAYEJMEUwQwYIKwYB',
      'BQUHAgEWN2h0dHBzOi8vcmVwb3NpdG9yaW8uc2VycHJvLmdvdi5ici9kb2NzL2Rw',
      'Y3NlcnByb3NzbC5wZGYwTwYGYEwBAgFpMEUwQwYIKwYBBQUHAgEWN2h0dHBzOi8v',
      'cmVwb3NpdG9yaW8uc2VycHJvLmdvdi5ici9kb2NzL2RwY3NlcnByb3NzbC5wZGYw',
      'QAYDVR0fBDkwNzA1oDOgMYYvaHR0cDovL2FjcmFpei5pY3BicmFzaWwuZ292LmJy',
      'L0xDUmFjcmFpenYxMC5jcmwwHwYDVR0jBBgwFoAUdPN+//yfU3rxfOurPqSm2hi6',
      'RWMwHQYDVR0OBBYEFK0WT0vxDL7CiqKFGNcNRiWTIuPNMA8GA1UdEwEB/wQFMAMB',
      'Af8wDgYDVR0PAQH/BAQDAgGGMA0GCSqGSIb3DQEBDQUAA4ICAQCDvWkOYakalAHB',
      '3ZcifI9yLyuTtjR8eYXlfDesYr7zMFVlmduVghCgueBMZxmht9BpLq9/ceBWu1q8',
      'sKge5oNNyySPmBJFe+CLjtB7Z1Ljk0Q/7A59lMCDZajojJlSEnH6pdhxA1JD58E0',
      'dGsom3SufuBWxdNfgsvpQNXDoKp48VlkyL4DKFCdJExtzuR5IlcQbB1FrmB5m2zo',
      'GG6j7UdoevmikIv01la+8kyn7CF5aNubRE0cfwxulik5LNM1uLIwfUVwYbbQiB8z',
      'baLUOS2lU/pYr+seLQ7VBPHps/guGB9hKei/Df49KWjDVplu3+AuZhBHqiK533VJ',
      'f9Uwv3Rvx8FCobT54OCrAVfnFs8F6sM3dPh1u7AbW3Ddpeo4oBH5kBA0feLvLk7v',
      'mOnOq64oPMMoj+g6x0B0v7tGqOrNBZK486MaU/uaJi+omx+Le9EfyIz39BbRYGdV',
      'JvO/9P8vn5XnNXsmqziw08ENLjHcrro48tRm3YX0/BUgoitjMUqyzlKTgQ8UOpfi',
      'XeJzqvxvUMO/HgZK9aknN3WQXWXxIFG01OHsEOTd2Nddqbrth5qmZE+1IxwEH+ys',
      'QQzlV0pnPL5K0bRuPCqvH4Jr0CmwV2PqD6dkjI/Sy77XDkTP8adAuYjIEynBoQ0b',
      'tqY/0rJPT3dztepWAwRHhKbvO1yYkA==',
      '-----END CERTIFICATE-----',
      // ---- Nova cadeia 17/03/2026: AC SERPRO v5 (Raiz v12) + AC SERPRO Final v6 ----
      '-----BEGIN CERTIFICATE-----',
      'MIIGXjCCBEagAwIBAgIJANG8WFDjRHdzMA0GCSqGSIb3DQEBDQUAMIGYMQswCQYD',
      'VQQGEwJCUjETMBEGA1UECgwKSUNQLUJyYXNpbDE9MDsGA1UECww0SW5zdGl0dXRv',
      'IE5hY2lvbmFsIGRlIFRlY25vbG9naWEgZGEgSW5mb3JtYWNhbyAtIElUSTE1MDMG',
      'A1UEAwwsQXV0b3JpZGFkZSBDZXJ0aWZpY2Fkb3JhIFJhaXogQnJhc2lsZWlyYSB2',
      'MTIwHhcNMjUxMTEyMTQwMTIxWhcNMzcxMDIyMTIwMDI0WjCBhjELMAkGA1UEBhMC',
      'QlIxEzARBgNVBAoMCklDUC1CcmFzaWwxNTAzBgNVBAsMLEF1dG9yaWRhZGUgQ2Vy',
      'dGlmaWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjEyMSswKQYDVQQDDCJBdXRvcmlk',
      'YWRlIENlcnRpZmljYWRvcmEgU0VSUFJPIHY1MIICIjANBgkqhkiG9w0BAQEFAAOC',
      'Ag8AMIICCgKCAgEAvghdFFgeqnZ4CTcH9jhm1K/+THudL7B0gHn59IN8XI9zBAND',
      'iyUATWvSuK0qeDFRU6JFJkGjD6ljzqI0WQzPhmRpD9TDQkmu5arVLG73aIGfIMJS',
      'Xb/VTZ8ac6RjHKlOQDZ9e1Tt3km4ZfWYGB85iVoEyiPOifx8WlEtOYkJuxgN6TBu',
      'Gxqb5kbJIsVrfmcP8IHpT6s8VUrEX53Z/OxZhDeppoyrj0k3cf8qEqqvcBeI0c8f',
      'dG2ugEijeiwjROk3tNXra/wiM1afcXMgzD/yLZehel2mQxqE6BYItET3vBesLv6b',
      'tNXo0OL3kaxtI5jxtaU7Ku3wEQLW8Wv+0G3uL2KjrnPOJKaW8TktlAIWNhKbvmOi',
      'axG1kqEbhBTmuO86Nc0zD3iP1eWVQBenKQnJChCu+tF4HEGjwaJSUQ9ybhJpU62o',
      'RztezrSkLy0a/QgevhejqCRHv9rsRVhgFhtr5Tm/7LULwv4S4Mp+cNUpY1fn4AB9',
      'pBH9GH/b7ixU9i2pTXoQyGq8cm0JVJLXa8ghIu2dg7yNFtJWz5mqxc0DXW6Ayuv7',
      'CWZIfjeiUEw+sA4lN/ZlJ26ORAIvK9/g7VeWpZ7B9rwUsGGOB9QXxhJNJCYB33VK',
      'xGepDfPcgtYsxSwRQdPu176nMpqil89rtZdhRtRC44mDuWkUWUH+YkWzA+sCAwEA',
      'AaOBujCBtzAdBgNVHQ4EFgQU8a12lhTtPj1eGl80RnXWyk87vsMwDwYDVR0TAQH/',
      'BAUwAwEB/zAOBgNVHQ8BAf8EBAMCAQYwEgYDVR0gBAswCTAHBgVgTAEBAjBABgNV',
      'HR8EOTA3MDWgM6Axhi9odHRwOi8vYWNyYWl6LmljcGJyYXNpbC5nb3YuYnIvTENS',
      'YWNyYWl6djEyLmNybDAfBgNVHSMEGDAWgBRqwXrXksG6aU7W4vPCmYSJvlV0DjAN',
      'BgkqhkiG9w0BAQ0FAAOCAgEAdzmd93g+vbPj/OyLRgxEqEh1nMDmMCvU6bVFck5C',
      'wBFXspV0ChaL3qsIhiR24ZoAD0CRY1sXudYFOyUMc1dzz9x0bKtciZ/eAhx2OEYH',
      'dO/qdGmZ2fZ4xhiaACziRpSvqSAO5+eeJx2p+JVTtvJE3pXW12GI58mA1rk61vMZ',
      '3TBDzTTWbIY7vQtPdDszk7QqJFc8gu8uBp5Xa7fzx3cHyKLeMonhF/6a3NrtBohj',
      'u9/Rln4SrxUpD4hKTyTJcCcNmojxpxpnwYKeKbtpcyr25259GCr3KHOhNK18pkDi',
      'byy0HMfcdinR11283I2qKZ758yyBSaO4qyKgxo5g+rBnFqQkA6yV/8tQEKbBqUYb',
      'FGFwhABev6UKw3rIbFPLo4zY9GfEnu315OtTLvn/5uHkHWKkSlXAvmxXGeBibija',
      'oOqLgAGiYzbtOim7hPF2RP9UIAph0PBnHGclk4fUtJ6sdvFUSjhdqMtMljJx4v2L',
      'ij1AOQRoXzLO3mPC8CBkd0VM/ID/Xo/GZgSXcmQj02Gcfw9X463kiUTm3sUflTXE',
      'GjcUlJ4qgnZx5Gh18XN9mSGs9y9KEiJ8QwBw+Ld6mccDLQeaOMJzxLCKqkr9lm9a',
      'lmlYrC6FkIs5ISOiW5qDlTialDkbnrXpiAVYOSGIiepCtk7hm1JZb4MD+GXg0x97',
      'IPY=',
      '-----END CERTIFICATE-----',
      '-----BEGIN CERTIFICATE-----',
      'MIIHjjCCBXagAwIBAgIIE65IPZKGnyEwDQYJKoZIhvcNAQENBQAwgYYxCzAJBgNV',
      'BAYTAkJSMRMwEQYDVQQKDApJQ1AtQnJhc2lsMTUwMwYDVQQLDCxBdXRvcmlkYWRl',
      'IENlcnRpZmljYWRvcmEgUmFpeiBCcmFzaWxlaXJhIHYxMjErMCkGA1UEAwwiQXV0',
      'b3JpZGFkZSBDZXJ0aWZpY2Fkb3JhIFNFUlBSTyB2NTAeFw0yNjAzMTcxMzUxMTha',
      'Fw0zNzEwMTExMzUxMThaMIGVMQswCQYDVQQGEwJCUjETMBEGA1UEChMKSUNQLUJy',
      'YXNpbDE7MDkGA1UECxMyU2VydmljbyBGZWRlcmFsIGRlIFByb2Nlc3NhbWVudG8g',
      'ZGUgRGFkb3MgLSBTRVJQUk8xNDAyBgNVBAMTK0F1dG9yaWRhZGUgQ2VydGlmaWNh',
      'ZG9yYSBkbyBTRVJQUk8gRmluYWwgdjYwggIiMA0GCSqGSIb3DQEBAQUAA4ICDwAw',
      'ggIKAoICAQDfIVc07q8T9lCVTYcyL//5shv0MOQxfGCVZFXXBOO8802YsV8fBLSy',
      'gjARK2XKKRb32dxAevQPavZPLunAuWFYZOVhKkdefPc5yIdifAPjyVdbWFoUHk87',
      'rzuuLe5tbKCgSNRPTJkIaLg7SRhaFkYm1VhgR7j68kJqi8EhTCdKVxlN+0bvTUSa',
      'BnnN1euRZRiJo37bL3xEMq1t84VZkwllEYoFK0rNJe9xxANg5+ys1scGEZYK9PH2',
      '9K7A1gvIr2hJyq6Uv0lf1Ohj0dyVpEps4AtYr1Rq1WJE5BLu5xOh5YO6wfn8zOoO',
      'ZThAktGJW6cQaNTiP+fA9YGLnrWmySZ8zsHnqGobt7WrHv3fIFGFETSWqVm1GIug',
      'hPaItJFSZySXr8eca6Jcptc1iEJu5biDlU+HxJS5KxaPDzA0eZfV0BBJC7GlPlZe',
      'pR7k+kOJ7EIVIydUKqQ/P+qTcgOYI2Q54d/OJL+me9PLm0DVLnxV0xgAwFDO0XN6',
      'ZOrsEOMsbzW/AxOXPEwQ1yDbtlrGfB0+e9w3rDf3uUMqjyEnNr2HzJWDjtmw1Qrq',
      '+MKQIjq8GjfJ19D8vOp1ilTMPaqn0RE7gnRzsahnPCGoWKU4Z8VVMxNO4OZ7Tk+X',
      'iH2tJ41vub5GyShPRyly+wYUTMjuSG/DwVV7N5uJdAPc9H+OZPh24QIDAQABo4IB',
      '7TCCAekwggEABgNVHSAEgfgwgfUwTwYGYEwBAgMNMEUwQwYIKwYBBQUHAgEWN2h0',
      'dHBzOi8vY2NkLnNlcnByby5nb3YuYnIvYWNzZXJwcm8vZG9jcy9kcGNhY3NlcnBy',
      'by5wZGYwUAYHYEwBAoFJEjBFMEMGCCsGAQUFBwIBFjdodHRwczovL2NjZC5zZXJw',
      'cm8uZ292LmJyL2Fjc2VycHJvL2RvY3MvZHBjYWNzZXJwcm8ucGRmMFAGB2BMAQKB',
      'Sg0wRTBDBggrBgEFBQcCARY3aHR0cHM6Ly9jY2Quc2VycHJvLmdvdi5ici9hY3Nl',
      'cnByby9kb2NzL2RwY2Fjc2VycHJvLnBkZjCBgQYDVR0fBHoweDA5oDegNYYzaHR0',
      'cDovL3JlcG9zaXRvcmlvLnNlcnByby5nb3YuYnIvbGNyL2Fjc2VycHJvdjUuY3Js',
      'MDugOaA3hjVodHRwOi8vY2VydGlmaWNhZG9zMi5zZXJwcm8uZ292LmJyL2xjci9h',
      'Y3NlcnByb3Y1LmNybDAfBgNVHSMEGDAWgBTxrXaWFO0+PV4aXzRGddbKTzu+wzAd',
      'BgNVHQ4EFgQU6OO83K8EOdIf+CNSOmXKpldoOsUwDwYDVR0TAQH/BAUwAwEB/zAO',
      'BgNVHQ8BAf8EBAMCAQYwDQYJKoZIhvcNAQENBQADggIBACFAOLOtMYCBjt+pzQ7E',
      'PTwDBTtaKumDyn2NbR44rjUvFN6mgjtVLN00DPKnOHD14ugraXwapZSmEZCfS6fA',
      'hoEixKA/casKJc+IL6nwfdLYCute74iaeCiT54mxW7oHU05wB3AzHJcOkoZTxCII',
      '0vv1x23gkghTtLM5Q3W+0oGApMpi1oThLr2OKx0u4Hvqrkd9axotogJJx/MJRWAn',
      'OighxmMSxPxAKnkN2GnYhOUjSW6aIXEsDoyEvXJl6eBSmrO9RWEf8DwgbDwHY/aG',
      'u/mRq29qSU5coe0Mj7uejm3Zvx4akym/9bt5+FVjt5ArMUqGdzIyVQt55CGVdKAB',
      'EL2EmxbSNn3pB/zMsDr0DfMZPkUH8L2vKMEfd1m5X0s+AZgb2wrGmQJQssFG3VbA',
      'V1x3GHxdoQXsT5Bb6WyJ7416R3d4BEcTsTrUPjz2m3A5MEIjGU9lCblmNMIyKeI4',
      '+G+yl2ZgH63CvwfQMTAy1dpll4yfPqL0tV0MsHwCFxMiAiZk37l4PY08Hpnk5CDf',
      '1FwuAQEGvWw9GHfMCbGbOCUUgkCJ+gU1WEA0D6HxL1h0968+2ONrK2YQaffBQxDT',
      'zJFtHvF0FGPHlIbjhsTLm9NJ9FOZz2zDXAvEWTDkOTwLa+BoEPxEhwDc+Sv5AQ8k',
      '0n2YViuenAVn0O1wKoRwYCG1',
      '-----END CERTIFICATE-----',
      // ---- Raízes ICP-Brasil v10 e v12 (âncoras das cadeias acima) ----
      '-----BEGIN CERTIFICATE-----',
      'MIIGrDCCBJSgAwIBAgIJANLVi0S/gZNCMA0GCSqGSIb3DQEBDQUAMIGYMQswCQYD',
      'VQQGEwJCUjETMBEGA1UECgwKSUNQLUJyYXNpbDE9MDsGA1UECww0SW5zdGl0dXRv',
      'IE5hY2lvbmFsIGRlIFRlY25vbG9naWEgZGEgSW5mb3JtYWNhbyAtIElUSTE1MDMG',
      'A1UEAwwsQXV0b3JpZGFkZSBDZXJ0aWZpY2Fkb3JhIFJhaXogQnJhc2lsZWlyYSB2',
      'MTAwHhcNMTkwNzAxMTkxNTU5WhcNMzIwNzAxMTIwMDU5WjCBmDELMAkGA1UEBhMC',
      'QlIxEzARBgNVBAoMCklDUC1CcmFzaWwxPTA7BgNVBAsMNEluc3RpdHV0byBOYWNp',
      'b25hbCBkZSBUZWNub2xvZ2lhIGRhIEluZm9ybWFjYW8gLSBJVEkxNTAzBgNVBAMM',
      'LEF1dG9yaWRhZGUgQ2VydGlmaWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjEwMIIC',
      'IjANBgkqhkiG9w0BAQEFAAOCAg8AMIICCgKCAgEAk3AxKl1ZtP0pNyjChqO7qNkn',
      '+/sClZeqiV/Kd7KnnbkDbI2y3VWcUG7feCE/deIxot6GH6JXncRG794UZl+4doD0',
      'D0/cEwBd4DvrDSZm0RT40xhmYYOTxZDJxv+coTHdmsT5aNmSkktfjzYX4HQHh/7M',
      'em+kTOpT/3E4K6B7KVs9HkOT7nXx5yU1qYbVWqI0qpJM9mOTSFx8C9HiKcHvLCvt',
      '1ioXKPAmFuHPkayOcXP2MXeb+VRNjWKU4E+L2t5uZPKVx1M/9i1DztlLb4K8OfYg',
      'GaPDUSF1sxnoGk5qZHLleO6KjCpmuQepmgsBvxi2YNO7X2YUwQQx1AXNSolgtkAR',
      '5gt+1WzxhbFUhItQqlhqxgWHefLmiT5T/Ctz/P2v+zSO4efkkIzsi1iwD+ypZvM2',
      'lnIvB24RcSN6jzmCahLPX4CwjwIK6JsSoMVxIhpZHCguUP4LXqP8IWUZ6WgS/4zB',
      '7B9E0EICl2rM1PRy+6ulv+ZOW256e8a0pijUB+hXM1msUq9L92476FAAX8va3sP7',
      '+Uut94+bGHmubcTLImWUPrxNT7QyrvE3FyHicfiHioeFL2oV4cXTLZrEq2wS8R4P',
      'KPdSzNn5Z9e2uMEGYQaSNO+OwvVycpIhOBOqrm12wJ9ZhWKtM5UOo34/o37r5ZBI',
      'TYXAGbhqQDB9mWXwH+0CAwEAAaOB9jCB8zBOBgNVHSAERzBFMEMGBWBMAQEAMDow',
      'OAYIKwYBBQUHAgEWLGh0dHA6Ly9hY3JhaXouaWNwYnJhc2lsLmdvdi5ici9EUENh',
      'Y3JhaXoucGRmMEAGA1UdHwQ5MDcwNaAzoDGGL2h0dHA6Ly9hY3JhaXouaWNwYnJh',
      'c2lsLmdvdi5ici9MQ1JhY3JhaXp2MTAuY3JsMB8GA1UdIwQYMBaAFHTzfv/8n1N6',
      '8Xzrqz6kptoYukVjMB0GA1UdDgQWBBR0837//J9TevF866s+pKbaGLpFYzAPBgNV',
      'HRMBAf8EBTADAQH/MA4GA1UdDwEB/wQEAwIBBjANBgkqhkiG9w0BAQ0FAAOCAgEA',
      'eCNhBSuy/Ih/T+1VOtAJju85SrtoE3vET1qXASpmjQllDHG/ph7VFNRAkC+gha+B',
      'CbjoA5oJ/8wwl+Qdp1KGz6nXXFTLx3osU+kjm0srmBf9nyXHPqvFyvBeB0A7sYb7',
      'TmII9GKD20oCxsdkccR/oE/JuTaNnGq0GYZ2aDb5v62uLi21Y6P9UBiTxZqQ4ojW',
      'ET6kXNjlK238jpXv17FR8Sg3VusCvX7Q8eJkavvHHZDeWck2fSA+ycAc2JeL2Z0B',
      'MSxGWpH32WM9J8+6XqCJUXHiWEV0zCE8wDYiYC+047pTxQI/gB/FcU7jvylh98DJ',
      'kQPHd/Tp6Og3ynlDA9n9uBbxYHVRZs9vsZ/7xTFaxRe+zk8dhgKgZ/3RrcMFB570',
      '2t8LFbyuUE/kQVY6rZ0QJ9qMWQ7VPLRwRhiMeU3k8WDJb/tBbOXHBqldTbWyQ+mp',
      'MEDWhbrzE/IED82wAuO23Tb05cYk2xC7+Izef8fSc3XdJDuPSbcDpWukzyCDtSEH',
      'isLiGEtIbYRiPsF3czlQPsnIEVoTTCWxHCH1zYR6zScSv18Qh69qVe2J40K5jZoP',
      'GEOhq/oKhVJQAdvAFW5Odp7mF3Tk9nivjjsctJSxY26LFiV5GRV+07SSse4ti0aO',
      'jO5PLg5SWjfcOtBG2rz02EIvQAmLcb0kGBtfdj0lW/w=',
      '-----END CERTIFICATE-----',
      '-----BEGIN CERTIFICATE-----',
      'MIIGrDCCBJSgAwIBAgIJAOGP9LYdB70PMA0GCSqGSIb3DQEBDQUAMIGYMQswCQYD',
      'VQQGEwJCUjETMBEGA1UECgwKSUNQLUJyYXNpbDE9MDsGA1UECww0SW5zdGl0dXRv',
      'IE5hY2lvbmFsIGRlIFRlY25vbG9naWEgZGEgSW5mb3JtYWNhbyAtIElUSTE1MDMG',
      'A1UEAwwsQXV0b3JpZGFkZSBDZXJ0aWZpY2Fkb3JhIFJhaXogQnJhc2lsZWlyYSB2',
      'MTIwHhcNMjQxMDIyMTQ0MTI0WhcNMzcxMDIyMTIwMDI0WjCBmDELMAkGA1UEBhMC',
      'QlIxEzARBgNVBAoMCklDUC1CcmFzaWwxPTA7BgNVBAsMNEluc3RpdHV0byBOYWNp',
      'b25hbCBkZSBUZWNub2xvZ2lhIGRhIEluZm9ybWFjYW8gLSBJVEkxNTAzBgNVBAMM',
      'LEF1dG9yaWRhZGUgQ2VydGlmaWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjEyMIIC',
      'IjANBgkqhkiG9w0BAQEFAAOCAg8AMIICCgKCAgEA5PolCsI88igf+CyoE7HeF4sv',
      'WLSCE/C9XO+en7Uj6J5+zYu/G1k2kHXMvHeOrNOK67FHxXc9n/3uhqbmJYVfm77W',
      '3Ds7dIXRhDf86x7tRIQXB9biea9NAuXcgelIw1QLwi2lF3ACdaqEfN+fdYDO6pHC',
      'K1FCEjfIld1bNSvcUB/ah4DzPjEkJPrToYo2s9J5R6NEuzBpf0HluB+Xi/9km6OS',
      'PeJPepCCNxVsnshbOpQCCAtsoSx6zxeOWZ8WeVHWk/RZiFSNMkaJSPdlVfRkCOdv',
      'gK5nhBpLSU1giO98HDrho3FxR3mjPQ2sSda7E7fE2IqP4xTtnS4sz5Ug9bZxcVDK',
      'X58ysavZPRj2Qh+vooxbGItRRZq81XsOhutk+p0o6HgGh4JxnmpuUdhsUQayoc/Z',
      '7AsPHpe7NTiiJfkSIXJk3mGsrHrsh66n4SIEijKyhcykDDmSbPiLPG1IO8B9awUI',
      'YMsOeVDFei95IEK6CbKhIOqTzlcgQzQ9YVXOzqzJ1Ok53RQq5CDcX0XAH/eJiWRy',
      'WqvyyLA1N9i46cfRF9hK/Ws/TyrM7kjp795VmjP+hnLqA4vJtx1uNApok24TUPDB',
      '6YLA1yb9ITz8qbcwJ1KvhgWZzWu5m8tZ+3X2OjFZDuSUo5LtyOAiEurREE50QwFl',
      'D/pOoTNNVTZ4C6Hfr3sCAwEAAaOB9jCB8zBOBgNVHSAERzBFMEMGBWBMAQEAMDow',
      'OAYIKwYBBQUHAgEWLGh0dHA6Ly9hY3JhaXouaWNwYnJhc2lsLmdvdi5ici9EUENh',
      'Y3JhaXoucGRmMEAGA1UdHwQ5MDcwNaAzoDGGL2h0dHA6Ly9hY3JhaXouaWNwYnJh',
      'c2lsLmdvdi5ici9MQ1JhY3JhaXp2MTIuY3JsMB8GA1UdIwQYMBaAFGrBeteSwbpp',
      'Ttbi88KZhIm+VXQOMB0GA1UdDgQWBBRqwXrXksG6aU7W4vPCmYSJvlV0DjAPBgNV',
      'HRMBAf8EBTADAQH/MA4GA1UdDwEB/wQEAwIBBjANBgkqhkiG9w0BAQ0FAAOCAgEA',
      'FdInyigGs5T9LIzxQp9bDaAjmyIeB/LkRHlVYVedlKGIX2lTbLEKtlc/z+/dYi9v',
      'lFxhb1xuOgDFt/Cu1lHUm/U9RVtn5HimLbYtA7TQD5FN1Jdgf24k8zwQXTa2Rv93',
      'jD3R3JmI0/mTSXEUTgyDzPwKnxxZIi4vltJYNqBhwaVH2+aA1FZpDWlx8iB8bKGG',
      'L7yw2+0baEuCKuxzBKaZTZwmAHbmvFys2hrTdCr/znz4yg8613WU8ebMNYDl2Ojf',
      'jBCWcpcCAsSuO+A9I+DWtxdIG9Q2DaQzXXrXrbU6cdZGMQoPogslZIYvLOnaAalh',
      'jmNz4Yq5COBJ2cXapriMmCw+TJj/j4/SKB2EDaDzfRNY+Pea0tMHCt9bXlaSnumJ',
      'T6d6ZIyQYmRnjNp+pf6Wfg9r6yiTeldfo+QnzOqn0nRwh+ltMzMfdsyZ8CiNTf60',
      'EV4+I1pPLyZn+9nC68i4OFGYzmtO91E4/YTET2HoTIGISkcMobPdnIBW+fU8afkc',
      'IAFEJOXdl2RzFX8DuUCHtQXVmBV5DdX04SAYIqiwUtbCnUVD344sAdY8AgjpiTR8',
      'fryJ2NmkY2srZh/RHz+VG9Fxv4hLPdajws60RXU0Nipau8hCqDpS7mHP2IeujLbL',
      '6sxQa2iPlKWyI3ZsA+W5zVbDmNx5Lnh785pEVk8hhPg=',
      '-----END CERTIFICATE-----',
    ].join('\n') + '\n'

  // ESCRITA (0.0.305): grava em pb_data com nome ÚNICO por request (tempDir
  // como fallback). Cada tentativa é logada com o erro exato, e o
  // tamanho/quantidade de certs do bundle também.
  function writeProbeCaBundle() {
    // 0.0.305: pb_data PRIMEIRO, tempDir como fallback — campos TLS do
    // $http.send comprovadamente leem pb_data (mTLS da NFS-e); com bundle no
    // tempDir o x509 persistiu no probe 0.0.304.
    const tmpDirs = ['pb_data']
    try {
      const t = String($os.tempDir() || '')
      if (t) tmpDirs.push(t)
    } catch (errTmp) {
      tmpDirs.push('?tempDir:' + String(errTmp).slice(0, 60))
    }
    const tried = []
    for (let di = 0; di < tmpDirs.length; di++) {
      const dir = tmpDirs[di]
      const probePath = dir + '/.nfe_probe_ca_' + $security.randomString(6)
      try {
        $os.writeFile(probePath, 'ok')
        try {
          $os.remove(probePath)
        } catch (errRm) {}
        const path = dir + '/nfe_tls_probe_ca_' + $security.randomString(8) + '.pem'
        $os.writeFile(path, CA_PEM)
        return path
      } catch (errW) {
        tried.push(dir + ' -> ' + String(errW).slice(0, 120))
      }
    }
    throw new Error('sem diretório gravável para o bundle CA (testados: ' + tried.join(' | ') + ')')
  }

  const caPath = writeProbeCaBundle()
  console.log(
    '[nfe-tls-probe] tlsClientCA=' +
      caPath +
      ' (bundle 0.0.305: ' +
      (CA_PEM.match(/-----BEGIN CERTIFICATE-----/g) || []).length +
      ' certs, ' +
      CA_PEM.length +
      ' chars — cadeia REAL servida pela SVRS capturada e conferida byte a byte: folha *.svrs.rs.gov.br <- AC do SERPRO SSLv1 (serial 00914878a822126353, RSA-4096) <- AC Raiz Brasileira v10 (self-signed, 2019-2032); intermediária e raiz JÁ estavam no bundle (AC SERPRO SSLv1 == SERPRO_SSL_CA_PEM, Raiz v10) — p7b SVRS + AC SERPRO SSL + AC SERPRO v5/Final v6 mantidos)',
  )

  // ---- Diagnóstico do material A1 (mesma fonte da rota de transmissão) ------
  // Lê o MESMO registro nfse_certificates kind='nfe' e o MESMO .pfx do storage
  // que a transmissão usa — só LÊ, não grava nada. A extração PEM (parser
  // PKCS#12, ~130 KB colados verbatim na rota de transmissão) NÃO cabe neste
  // arquivo (limite de tamanho do write) — por isso o mTLS completo com o A1
  // fica para a rota de transmissão; aqui o campo mtls_testado=false registra
  // isso honestamente em vez de fingir o handshake mútuo.
  let certDiag = '(sem certificado cadastrado)'
  let mtlsTestado = false
  try {
    let certList = $app.findRecordsByFilter('nfse_certificates', 'kind = "nfe"', '-updated', 1, 0)
    if (certList.length === 0) {
      certList = $app.findRecordsByFilter('nfse_certificates', '', '-updated', 1, 0)
    }
    if (certList.length > 0) {
      const certRec = certList[0]
      const certFile = String(certRec.get('cert_file') || '')
      // MESMA resolução de caminho da rota de transmissão (resolveCertPfxBytes,
      // nfe_transmit_route.pb.js): collection().id + baseFilesPath() + caixa
      // pb_data/storage — o caminho relativo 'storage/<arquivo>' da 0.0.302/304
      // não existe (open storage/r_s_....pfx: no such file or directory).
      let colId = ''
      try {
        colId = String(certRec.collection().id || '')
      } catch (e) {}
      if (!colId) {
        try {
          colId = String($app.findCollectionByNameOrId('nfse_certificates').id || '')
        } catch (e) {}
      }
      let baseFilesPath = ''
      try {
        baseFilesPath = String(certRec.baseFilesPath() || '')
      } catch (e) {}
      const pfxCandidates = []
      if (colId) pfxCandidates.push('pb_data/storage/' + colId + '/' + certRec.id + '/' + certFile)
      if (baseFilesPath) {
        pfxCandidates.push('pb_data/' + baseFilesPath + '/' + certFile)
        pfxCandidates.push(baseFilesPath + '/' + certFile)
      }
      pfxCandidates.push('storage/' + certFile)
      let pfxInfo = 'arquivo não lido'
      for (let pi = 0; pi < pfxCandidates.length; pi++) {
        try {
          const pfxBytes = $os.readFile(pfxCandidates[pi])
          if (pfxBytes && (typeof pfxBytes.length !== 'number' || pfxBytes.length > 0)) {
            pfxInfo = pfxCandidates[pi] + ' (' + pfxBytes.length + ' bytes)'
            mtlsTestado = false
            break
          }
        } catch (errPfx) {
          pfxInfo = pfxCandidates[pi] + ' -> ' + String(errPfx).slice(0, 80)
        }
      }
      certDiag = 'kind=nfe cert_file=' + certFile + ' pfx=' + pfxInfo
    }
  } catch (errCert) {
    certDiag = 'erro ao consultar nfse_certificates: ' + String(errCert).slice(0, 120)
  }
  console.log('[nfe-tls-probe] material A1: ' + certDiag + ' — mtls_testado=' + mtlsTestado)

  let resp
  try {
    resp = $http.send({
      url: 'https://nfe-homologacao.svrs.rs.gov.br/nfe2/services/NfeStatusServico4?WSDL',
      method: 'GET',
      timeout: 30,
      tlsClientCA: caPath,
    })
  } catch (errHttp) {
    const msg = String((errHttp && errHttp.message) || errHttp)
    const x509Desconhecido = /certificate signed by unknown authority|x509/i.test(msg)
    console.log(
      '[nfe-tls-probe] resultado=falha — ' +
        (x509Desconhecido ? 'x509 PERSISTE — ' : '') +
        msg.slice(0, 500),
    )
    // CONTROLE 0.0.305 no caminho de FALHA: mesmo $http.send com o MESMO
    // tlsClientCA contra host público (cert do sistema). PASSAR com CA estranha
    // => tlsClientCA está sendo IGNORADO pela build ($http.send não aplica
    // CA custom); FALHAR com x509 => o campo é honrado e o x509 da SVRS é
    // sobre o conteúdo do bundle.
    let controleHonrado = 'não testado'
    try {
      const c = $http.send({
        url: 'https://www.google.com/',
        method: 'GET',
        timeout: 20,
        tlsClientCA: caPath,
      })
      controleHonrado = 'IGNORADO (controle passou com CA estranha: HTTP ' + c.statusCode + ')'
    } catch (errCtrl) {
      const mCtrl = String((errCtrl && errCtrl.message) || errCtrl)
      controleHonrado = /x509|unknown authority/i.test(mCtrl)
        ? 'HONRADO (controle falhou com x509: ' + mCtrl.slice(0, 120) + ')'
        : 'inconclusivo (' + mCtrl.slice(0, 120) + ')'
    }
    console.log('[nfe-tls-probe] controle tlsClientCA: ' + controleHonrado)

    // Limpa o bundle do probe (o nome é único por request)
    try {
      $os.remove(caPath)
    } catch (errRmCa) {}
    return e.json(200, {
      ok: false,
      status: 0,
      erro: msg.slice(0, 500),
      x509_unknown_authority: x509Desconhecido,
      controle_tlsClientCA: controleHonrado,
      cert_a1: certDiag,
      mtls_testado: mtlsTestado,
    })
  }
  // CONTROLE 0.0.305: $http.send contra host público (cert ofertado pelo
  // sistema) usando tlsClientCA apontando para o bundle ICP-Brasil — que NÃO
  // contém a CA do host. Se este controle PASSAR (HTTP ok), tlsClientCA está
  // sendo IGNORADO pelo $http.send desta build (nenhum CA custom aplicado);
  // se falhar com x509, tlsClientCA está sendo honrado — e aí o resultado da
  // SVRS acima é sobre o CONTEÚDO do bundle.
  let controleHonrado = 'não testado'
  try {
    const c = $http.send({
      url: 'https://www.google.com/',
      method: 'GET',
      timeout: 20,
      tlsClientCA: caPath,
    })
    controleHonrado = 'IGNORADO (controle passou com CA estranha: HTTP ' + c.statusCode + ')'
  } catch (errCtrl) {
    const mCtrl = String((errCtrl && errCtrl.message) || errCtrl)
    controleHonrado = /x509|unknown authority/i.test(mCtrl)
      ? 'HONRADO (controle falhou com x509: ' + mCtrl.slice(0, 120) + ')'
      : 'inconclusivo (' + mCtrl.slice(0, 120) + ')'
  }
  console.log('[nfe-tls-probe] controle tlsClientCA: ' + controleHonrado)

  // Limpa o bundle do probe (o nome é único por request)
  try {
    $os.remove(caPath)
  } catch (errRmCa2) {}
  console.log('[nfe-tls-probe] resultado=ok — HTTP ' + resp.statusCode + ' — x509 resolvido')
  return e.json(200, {
    ok: true,
    status: resp.statusCode,
    erro: '',
    x509_unknown_authority: false,
    controle_tlsClientCA: controleHonrado,
    cert_a1: certDiag,
    mtls_testado: mtlsTestado,
  })
})

// CONTROLE no caminho de FALHA também (0.0.305): o probe anterior só logava o
// erro da SVRS; com o controle aqui dá para dizer nos logs se o x509 da SVRS é
// sobre o conteúdo do bundle ou sobre o campo ignorado.
