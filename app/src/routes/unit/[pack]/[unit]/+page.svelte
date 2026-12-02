<script lang="ts">
	import { page } from '$app/state';
	import KnownView from '$lib/KnownView.svelte';

	let { data } = $props();

	// ?skill=produce shows what was earned by typing, where a Type round's results lead.
	const skill = $derived(
		data.unit.typing && page.url.searchParams.get('skill') === 'produce' ? 'produce' : 'recognise'
	);
</script>

<KnownView pack={data.pack} unit={data.unit} {skill} />
