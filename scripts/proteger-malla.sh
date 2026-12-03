#!/bin/sh
set -eu
for fw in iptables ip6tables; do
  for rule in "tcp 2377,7946" "udp 4789,7946"; do
    set -- $rule
    "$fw" -w -t raw -C PREROUTING -i eth0 -p "$1" -m multiport --dports "$2" -m comment --comment lake-seguridad -j DROP 2>/dev/null || "$fw" -w -t raw -I PREROUTING -i eth0 -p "$1" -m multiport --dports "$2" -m comment --comment lake-seguridad -j DROP
  done
done
