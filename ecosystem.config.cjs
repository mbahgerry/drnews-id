module.exports = {
  apps: [
    {
      name: 'drnews-id',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -H 127.0.0.1 -p 3000',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        HOSTNAME: '127.0.0.1',
        PORT: '3000',
        NEXT_TELEMETRY_DISABLED: '1',
      },
      time: true,
    },
  ],
}
