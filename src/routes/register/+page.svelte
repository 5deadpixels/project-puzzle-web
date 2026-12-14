<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	let username = $state('');
	let password = $state('');
	let confirmPassword = $state('');
	let errorMsg = $state('');
	let submitting = $state(false);

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (submitting) return;

		if (password !== confirmPassword) {
			errorMsg = 'Passwords do not match.';
			return;
		}

		errorMsg = '';
		submitting = true;

		try {
			const res = await fetch('/api/auth/register', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ username, password })
			});

			const payload = (await res.json()) as { error?: string };
			if (!res.ok) {
				errorMsg = payload.error ?? 'Registration failed.';
				return;
			}

			await goto(resolve('/'), { invalidateAll: true });
		} catch {
			errorMsg = 'Network error while creating account.';
		} finally {
			submitting = false;
		}
	}
</script>

<main class="auth-page">
	<div class="card">
		<p class="eyebrow">SHADOWNET // ACCESS CONTROL</p>
		<h1>CREATE ACCOUNT</h1>
		<p class="lead">Choose a handle (3–32 chars) and password (min 8 chars).</p>

		<form onsubmit={handleSubmit}>
			<label class="field">
				<span>Username</span>
				<input
					type="text"
					name="username"
					bind:value={username}
					autocomplete="username"
					minlength={3}
					maxlength={32}
					required
				/>
			</label>

			<label class="field">
				<span>Password</span>
				<input
					type="password"
					name="password"
					bind:value={password}
					autocomplete="new-password"
					minlength={8}
					maxlength={128}
					required
				/>
			</label>

			<label class="field">
				<span>Confirm Password</span>
				<input
					type="password"
					name="confirmPassword"
					bind:value={confirmPassword}
					autocomplete="new-password"
					minlength={8}
					maxlength={128}
					required
				/>
			</label>

			{#if errorMsg}
				<p class="error" role="alert">{errorMsg}</p>
			{/if}

			<button type="submit" class="btn primary" disabled={submitting}>
				{submitting ? 'Creating account...' : 'Register'}
			</button>
		</form>

		<p class="switch">
			Already have an account? <a href={resolve('/login')}>Sign in</a>
		</p>
	</div>
</main>

<style>
	:global(html, body) {
		margin: 0;
		padding: 0;
		background: #0a0c10;
		color: #e5e7eb;
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
	}

	.auth-page {
		min-height: 100vh;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 24px;
	}

	.card {
		width: min(420px, 100%);
		background: #11161f;
		border: 1px solid #263042;
		border-radius: 8px;
		padding: 28px;
	}

	.eyebrow {
		margin: 0 0 6px 0;
		font-size: 12px;
		color: #34d399;
		letter-spacing: 0.08em;
	}

	h1 {
		margin: 0 0 8px 0;
		font-size: 24px;
		color: #f9fafb;
	}

	.lead {
		margin: 0 0 20px 0;
		font-size: 13px;
		color: #9ca3af;
	}

	form {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 12px;
		color: #9ca3af;
	}

	input {
		width: 100%;
		box-sizing: border-box;
		padding: 10px 12px;
		background: #0a0c10;
		border: 1px solid #334155;
		border-radius: 5px;
		color: #f9fafb;
		font-family: inherit;
		font-size: 14px;
	}

	input:focus {
		outline: none;
		border-color: #34d399;
	}

	.error {
		margin: 0;
		color: #f87171;
		font-size: 13px;
	}

	.btn {
		padding: 10px 18px;
		border-radius: 5px;
		font-family: inherit;
		font-size: 14px;
		font-weight: 600;
		cursor: pointer;
		border: 1px solid #334155;
		background: #1b2432;
		color: #e5e7eb;
	}

	.btn.primary {
		background: #065f46;
		border-color: #10b981;
		color: #ecfdf5;
	}

	.btn.primary:hover:not(:disabled) {
		background: #047857;
	}

	.btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.switch {
		margin: 18px 0 0 0;
		font-size: 13px;
		color: #9ca3af;
	}

	.switch a {
		color: #34d399;
		text-decoration: none;
	}

	.switch a:hover {
		text-decoration: underline;
	}
</style>
