import axios from 'axios'
import csvToJson from 'convert-csv-to-json'
import { writeFile } from 'fs/promises'

const csvUrl = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQHF8F6D7JrhD582SnST_iUMwA4xcwR95OtwNgRgyW-a1jDXt2klavZoXP9WECFYlxSsaI50R4WJXbZ/pub?gid=0&single=true&output=csv'

const unsafeKeys = new Set(['__proto__', 'constructor', 'prototype'])

function set (target: Record<string, any>, path: string, value: unknown) {
  const keys = path.split('.')
  if (keys.some(key => unsafeKeys.has(key))) {
    throw new Error(`Unsafe path: ${path}`)
  }

  let current = target
  keys.slice(0, -1).forEach((key) => {
    current[key] ??= {}
    current = current[key]
  })
  current[keys[keys.length - 1]] = value
}

async function downloadI18nMessages () {
  const { data } = await axios.get(csvUrl)
  const json = csvToJson.fieldDelimiter(',').csvStringToJson(data)

  const locales = Object.keys(json[0]).filter(key => key !== 'path')

  locales.forEach(async (locale) => {
    const output = {}
    const filePath = `./messages/${locale}.json`

    json.forEach((row) => {
      const { path } = row
      if (!path) return
      set(output, path, row[locale])
    })

    await writeFile(filePath, JSON.stringify(output, null, 2))
  })
}

void downloadI18nMessages()
