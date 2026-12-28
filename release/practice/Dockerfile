# A server like the real one, as a container: Ubuntu with its own Docker, a proxy and ssh. The one who logs in may use sudo.
FROM ubuntu:24.04
RUN apt-get update \
  && apt-get install -y --no-install-recommends docker.io iptables openssh-server nginx python3 curl sudo ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && useradd -m -s /bin/bash -G docker visitor-of-the-server \
  && echo 'visitor-of-the-server ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/practice \
  && mkdir /run/sshd
COPY nginx.conf /etc/nginx/sites-enabled/default
COPY start.sh /start.sh
CMD ["bash", "/start.sh"]
