module.exports = {
  apps: [
    {
      name: "liennghi",
      cwd: __dirname,
      script: ".next/standalone/server.js",

      exec_mode: "fork",
      instances: 1,
      autorestart: true,

      // Node >= 20.6 hỗ trợ nạp trực tiếp file .env
      node_args: "--env-file=.env --max-old-space-size=512",

      // RSS gồm cả V8 heap, Sharp/native buffer và mã ứng dụng
      max_memory_restart: "750M",

      env_production: {
        NODE_ENV: "production",
        PORT: "3002",
        HOSTNAME: "127.0.0.1",
        NEXTAUTH_URL: "https://liennghi.com",
        AUTH_TRUST_HOST: "true"
      },

      time: true
    }
  ]
}