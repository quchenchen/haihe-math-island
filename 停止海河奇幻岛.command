#!/bin/zsh
# Stop only this project's local static server.
cd "${0:a:h}" || exit 1
for server in $(/usr/sbin/lsof -nP -tiTCP:4197 -sTCP:LISTEN | /usr/bin/sort -u); do
  command_line=$(ps -p "$server" -o command=)
  if [[ "$command_line" == *"node scripts/serve.mjs"* ]] && /usr/sbin/lsof -a -p "$server" -d cwd -Fn | /usr/bin/grep -Fxq "n$PWD"; then
    kill -TERM "$server"
    echo '海河奇幻岛本地服务已停止。'
    exit 0
  fi
done
echo '本项目没有正在运行的本地服务。'
