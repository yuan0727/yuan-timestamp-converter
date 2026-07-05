<script lang="ts">
  import {
    buildReport,
    getCurrentTimeParts,
    parseBatch,
    parseDateTime,
    parseTimestamp,
    type BatchResult,
    type ParsedTimestamp,
    type TimeParts,
    type TimestampUnit
  } from './lib/core/tool';

  let now = Date.now();
  let singleInput = String(Math.floor(now / 1000));
  let dateInput = '';
  let batchInput = '';
  let unit: TimestampUnit = 'auto';
  let copyState = '';
  let error = '';

  const timer = window.setInterval(() => {
    now = Date.now();
  }, 1000);

  window.addEventListener('beforeunload', () => window.clearInterval(timer));

  $: current = getCurrentTimeParts(now);
  $: singleResult = convertSingle(singleInput, unit);
  $: dateResult = convertDate(dateInput);
  $: batchResult = parseBatch(batchInput, unit, now);
  $: report = buildReport([
    ...(singleResult ? [singleResult] : []),
    ...(dateResult ? [dateResult] : []),
    ...batchResult.parsed
  ]);

  function convertSingle(value: string, selectedUnit: TimestampUnit): ParsedTimestamp | null {
    if (!value.trim()) return null;
    try {
      error = '';
      return parseTimestamp(value, selectedUnit, now);
    } catch (err) {
      error = err instanceof Error ? err.message : '转换失败';
      return null;
    }
  }

  function convertDate(value: string): ParsedTimestamp | null {
    if (!value.trim()) return null;
    try {
      return parseDateTime(value);
    } catch {
      return null;
    }
  }

  async function copyText(value: string, label: string) {
    if (!value) return;
    await navigator.clipboard.writeText(value);
    copyState = `${label}已复制`;
    window.setTimeout(() => {
      copyState = '';
    }, 1400);
  }

  function exportReport() {
    if (!report) return;
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `timestamp-report-${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function fillCurrent() {
    singleInput = String(current.seconds);
  }
</script>

<main class="app-shell">
  <section class="workspace" aria-label="时间戳转换器">
    <header class="topbar">
      <div>
        <p class="eyebrow">Yuan Tools</p>
        <h1>时间戳转换器</h1>
      </div>
      <div class="top-actions">
        <button type="button" on:click={fillCurrent}>填入当前秒</button>
        <button class="primary" type="button" on:click={exportReport} disabled={!report}>导出报告</button>
      </div>
    </header>

    <section class="now-strip" aria-label="当前时间">
      {@render TimeCell('当前秒', String(current.seconds), '当前秒')}
      {@render TimeCell('当前毫秒', String(current.milliseconds), '当前毫秒')}
      {@render TimeCell('北京时间', current.beijing, '北京时间')}
      {@render TimeCell('ISO', current.iso, 'ISO')}
    </section>

    <div class="tool-layout">
      <section class="panel input-panel" aria-label="输入区域">
        <div class="panel-head">
          <div>
            <p class="eyebrow">Input</p>
            <h2>单个转换</h2>
          </div>
          <select bind:value={unit} aria-label="时间戳单位">
            <option value="auto">自动识别</option>
            <option value="seconds">秒</option>
            <option value="milliseconds">毫秒</option>
          </select>
        </div>

        <label>
          <span>时间戳</span>
          <input bind:value={singleInput} placeholder="例如 1720000000 或 1720000000000" />
        </label>

        <label>
          <span>时间字符串转时间戳</span>
          <input bind:value={dateInput} placeholder="例如 2026-07-06 12:30:00" />
        </label>

        <label>
          <span>批量转换</span>
          <textarea bind:value={batchInput} placeholder="一行一个时间戳，支持秒和毫秒"></textarea>
        </label>
      </section>

      <section class="panel result-panel" aria-label="结果区域">
        <div class="panel-head">
          <div>
            <p class="eyebrow">Result</p>
            <h2>转换结果</h2>
          </div>
          <button type="button" on:click={() => copyText(report, '报告')} disabled={!report}>复制报告</button>
        </div>

        {#if error}
          <div class="notice error">{error}</div>
        {/if}

        {#if copyState}
          <div class="notice success">{copyState}</div>
        {/if}

        {#if singleResult}
          {@render ResultCard('时间戳解析', singleResult)}
        {:else}
          <div class="empty-state">输入时间戳后会立即显示本地时间、北京时间、UTC 和 ISO。</div>
        {/if}

        {#if dateResult}
          {@render ResultCard('时间字符串解析', dateResult)}
        {/if}

        {#if batchResult.parsed.length || batchResult.failed.length}
          {@render BatchList(batchResult)}
        {/if}
      </section>
    </div>
  </section>
</main>

{#snippet field(label: string, value: string)}
  <div class="field">
    <span>{label}</span>
    <strong>{value}</strong>
  </div>
{/snippet}

{#snippet ResultCard(title: string, item: ParsedTimestamp)}
  <article class="result-card">
    <div class="result-title">
      <h3>{title}</h3>
      <button type="button" on:click={() => copyText(String(item.milliseconds), '毫秒时间戳')}>复制毫秒</button>
    </div>
    <div class="result-grid">
      {@render field('识别单位', item.unit === 'seconds' ? '秒' : '毫秒')}
      {@render field('秒级时间戳', String(Math.floor(item.milliseconds / 1000)))}
      {@render field('毫秒级时间戳', String(item.milliseconds))}
      {@render field('本地时间', item.local)}
      {@render field('北京时间', item.beijing)}
      {@render field('UTC 时间', item.utc)}
      {@render field('ISO 8601', item.iso)}
      {@render field('相对现在', item.relative)}
    </div>
  </article>
{/snippet}

{#snippet TimeCell(label: string, value: string, copyLabel: string)}
  <button class="time-cell" type="button" on:click={() => copyText(value, copyLabel)}>
    <span>{label}</span>
    <strong>{value}</strong>
  </button>
{/snippet}

{#snippet BatchList(result: BatchResult)}
  <article class="result-card">
    <div class="result-title">
      <h3>批量结果</h3>
      <span>{result.parsed.length} 成功 / {result.failed.length} 失败</span>
    </div>
    <div class="batch-list">
      {#each result.parsed as item}
        <div>
          <strong>{item.original}</strong>
          <span>{item.beijing}</span>
        </div>
      {/each}
      {#each result.failed as item}
        <div class="failed">
          <strong>{item.original}</strong>
          <span>{item.message}</span>
        </div>
      {/each}
    </div>
  </article>
{/snippet}
