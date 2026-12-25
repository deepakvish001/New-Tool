/** Reference data: "## Group" headings followed by "entry :: explanation" lines. */
export const PORTS = `
## Web
80/tcp :: HTTP, unencrypted web traffic
443/tcp :: HTTPS, encrypted web traffic (HTTP/1.1 and HTTP/2)
443/udp :: HTTP/3 over QUIC
8080/tcp :: Alternative HTTP port, common for proxies and app servers
8443/tcp :: Alternative HTTPS port
8000/tcp :: Development servers (Django, Python http.server)
8888/tcp :: Jupyter Notebook and other development servers
3000/tcp :: Development servers (Express, Next.js, Rails), Grafana
4200/tcp :: Angular development server
4321/tcp :: Astro development server
5173/tcp :: Vite development server
5000/tcp :: Flask development server, Docker registry; also AirPlay on macOS
9000/tcp :: PHP-FPM, SonarQube, MinIO API
## Remote access
22/tcp :: SSH, SFTP and SCP
23/tcp :: Telnet, unencrypted; do not use on public networks
3389/tcp+udp :: Remote Desktop Protocol (RDP)
5900/tcp :: VNC remote screen (5900 + display number)
5985/tcp :: WinRM over HTTP
5986/tcp :: WinRM over HTTPS
## Email
25/tcp :: SMTP between mail servers; often blocked for home connections
465/tcp :: SMTP submission with implicit TLS
587/tcp :: SMTP submission with STARTTLS
110/tcp :: POP3
995/tcp :: POP3 over TLS
143/tcp :: IMAP
993/tcp :: IMAP over TLS
4190/tcp :: ManageSieve mail filters
## File transfer and sharing
20/tcp :: FTP data (active mode)
21/tcp :: FTP control
69/udp :: TFTP
989/tcp :: FTPS data
990/tcp :: FTPS control (implicit TLS)
445/tcp :: SMB file sharing
137/udp :: NetBIOS name service
138/udp :: NetBIOS datagram service
139/tcp :: NetBIOS session service (old SMB)
548/tcp :: Apple Filing Protocol (AFP)
873/tcp :: rsync daemon
2049/tcp+udp :: NFS
3260/tcp :: iSCSI target
## Databases and caches
1433/tcp :: Microsoft SQL Server
1434/udp :: SQL Server Browser
1521/tcp :: Oracle Database listener
3306/tcp :: MySQL and MariaDB
33060/tcp :: MySQL X Protocol
5432/tcp :: PostgreSQL
6379/tcp :: Redis and Valkey
11211/tcp :: Memcached
27017/tcp :: MongoDB
5984/tcp :: CouchDB
7000/tcp :: Cassandra cluster traffic
9042/tcp :: Cassandra CQL clients
8123/tcp :: ClickHouse HTTP
9200/tcp :: Elasticsearch and OpenSearch HTTP
9300/tcp :: Elasticsearch node traffic
8086/tcp :: InfluxDB
7474/tcp :: Neo4j browser
7687/tcp :: Neo4j Bolt
26257/tcp :: CockroachDB
## Messaging and streaming
1883/tcp :: MQTT
8883/tcp :: MQTT over TLS
5672/tcp :: AMQP (RabbitMQ)
15672/tcp :: RabbitMQ management page
9092/tcp :: Apache Kafka broker
2181/tcp :: ZooKeeper clients
4222/tcp :: NATS clients
61616/tcp :: ActiveMQ
5222/tcp :: XMPP clients
6667/tcp :: IRC
6697/tcp :: IRC over TLS
554/tcp :: RTSP cameras and streams
1935/tcp :: RTMP live streaming
5060/tcp+udp :: SIP calls
5061/tcp :: SIP over TLS
3478/tcp+udp :: STUN and TURN (WebRTC)
## Network services
53/tcp+udp :: DNS
853/tcp :: DNS over TLS
67/udp :: DHCP server
68/udp :: DHCP client
123/udp :: NTP time
161/udp :: SNMP queries
162/udp :: SNMP traps
179/tcp :: BGP routing
514/udp :: Syslog
6514/tcp :: Syslog over TLS
1812/udp :: RADIUS authentication
1813/udp :: RADIUS accounting
1900/udp :: SSDP / UPnP discovery
5353/udp :: Multicast DNS (Bonjour)
631/tcp :: IPP printing (CUPS)
9100/tcp :: Raw printing (JetDirect); also Prometheus node exporter
## Directory and login
88/tcp+udp :: Kerberos
389/tcp+udp :: LDAP
636/tcp :: LDAP over TLS
135/tcp :: Microsoft RPC endpoint mapper
3268/tcp :: Active Directory global catalog
3269/tcp :: Global catalog over TLS
49/tcp :: TACACS+
## VPN
500/udp :: IPsec IKE
4500/udp :: IPsec NAT traversal
1194/udp :: OpenVPN
51820/udp :: WireGuard (usual port)
1701/udp :: L2TP
1723/tcp :: PPTP, outdated and insecure
## Containers and DevOps
2375/tcp :: Docker API without encryption; never expose it
2376/tcp :: Docker API over TLS
2377/tcp :: Docker Swarm management
6443/tcp :: Kubernetes API server
10250/tcp :: Kubernetes kubelet API
2379/tcp :: etcd clients
2380/tcp :: etcd peers
8500/tcp :: Consul HTTP API
8200/tcp :: HashiCorp Vault
9090/tcp :: Prometheus
9093/tcp :: Prometheus Alertmanager
5601/tcp :: Kibana
4317/tcp :: OpenTelemetry OTLP over gRPC
4318/tcp :: OpenTelemetry OTLP over HTTP
9418/tcp :: Git protocol
3690/tcp :: Subversion
## Games
25565/tcp :: Minecraft Java Edition
19132/udp :: Minecraft Bedrock Edition
27015/udp :: Source engine games (Counter-Strike)
## Ranges
0-1023 :: System ports; on Linux only root may open them by default
1024-49151 :: Registered ports
49152-65535 :: Dynamic ports for outgoing connections
`;

export const LINUX = `
## Files and folders
ls -lah :: List all files with sizes in readable units
cd - :: Go back to the previous folder
pwd :: Show the current folder
mkdir -p a/b/c :: Create nested folders
cp -r source/ target/ :: Copy a folder
mv old.txt new.txt :: Move or rename
rm -r folder/ :: Delete a folder and its content (no trash!)
touch file.txt :: Create an empty file or update its time
ln -s /path/target link :: Create a symbolic link
file photo :: Detect the type of a file
stat file.txt :: Show size, owner and times
realpath file.txt :: Show the full path
tree -L 2 :: Show folders as a tree, two levels deep
## Find
find . -name "*.log" :: Find files by name
find . -type f -size +100M :: Find files over 100 MB
find . -mtime -1 :: Files changed in the last 24 hours
find . -name "*.tmp" -delete :: Find and delete; run it without -delete first
grep -rn "text" . :: Search text in all files, with line numbers
grep -ril "text" . :: List files that contain text, ignoring case
which node :: Show where a program is
## View and edit text
cat file.txt :: Print a file
less file.txt :: Scroll through a file (q quits)
head -n 20 file.txt :: First 20 lines
tail -f app.log :: Follow a log while it grows
wc -l file.txt :: Count lines
sort file.txt | uniq -c | sort -rn :: Count and rank repeated lines
cut -d, -f1,3 data.csv :: Columns 1 and 3 of a simple CSV
awk '{print $1}' file.txt :: Print the first column
sed -i 's/old/new/g' file.txt :: Replace text in a file (GNU sed)
tr 'a-z' 'A-Z' < file.txt :: Convert to capitals
diff -u old.txt new.txt :: Compare two files
nano file.txt :: Simple editor (Ctrl+X quits)
## Permissions
chmod +x script.sh :: Make a script runnable
chmod 644 file.txt :: Owner may write, everyone may read
chown -R user:group folder/ :: Change owner of a folder
sudo command :: Run as administrator
umask :: Show default permission mask
id :: Show your user and groups
## Processes
ps aux | grep nginx :: Find a process
top :: Live view of processes (htop is nicer)
kill 1234 :: Ask a process to stop
kill -9 1234 :: Force a process to stop
pkill -f name :: Stop processes by command line
command & :: Run in the background
nohup command & :: Keep running after logout
jobs :: List background jobs
fg %1 :: Bring job 1 to the front
time command :: Measure how long a command takes
watch -n 2 command :: Repeat a command every 2 seconds
## Disk and system
df -h :: Free disk space
du -sh * | sort -h :: Size of each item here, sorted
free -h :: Memory use
uptime :: Running time and load
uname -a :: Kernel and system
lsblk :: List disks and partitions
cat /etc/os-release :: Distribution and version
nproc :: Number of processor cores
dmesg -T | tail :: Latest kernel messages
## Network
ip a :: Network addresses
ss -tulpn :: Open ports and the programs behind them
ping -c 4 example.com :: Test a connection
curl -I https://example.com :: Show only response headers
curl -O https://example.com/file.zip :: Download a file
wget -c https://example.com/file.zip :: Download and resume
dig example.com A +short :: Look up DNS
traceroute example.com :: Show the route
ssh user@host :: Log in to a server
ssh -L 8080:localhost:80 user@host :: Forward local port 8080 to the server
scp file.txt user@host:/path/ :: Copy a file to a server
rsync -avz --progress src/ user@host:/dst/ :: Synchronize folders
nc -zv host 443 :: Test if a port is open
## Archives
tar -czf backup.tar.gz folder/ :: Create a .tar.gz
tar -xzf backup.tar.gz :: Extract a .tar.gz
tar -tf backup.tar.gz :: List the content
zip -r files.zip folder/ :: Create a ZIP
unzip files.zip -d target/ :: Extract a ZIP
gunzip file.gz :: Extract a .gz file
## Packages
sudo apt update && sudo apt upgrade :: Update Debian or Ubuntu
sudo apt install name :: Install on Debian or Ubuntu
sudo dnf install name :: Install on Fedora or RHEL
sudo pacman -S name :: Install on Arch
sudo apk add name :: Install on Alpine
## Services and logs
systemctl status nginx :: State of a service
sudo systemctl restart nginx :: Restart a service
sudo systemctl enable --now nginx :: Start now and at every boot
journalctl -u nginx -f :: Follow the log of a service
journalctl --since "1 hour ago" :: Recent system log
crontab -e :: Edit scheduled jobs
## Shell
command > out.txt :: Write output to a file
command >> out.txt :: Append output to a file
command > out.txt 2>&1 :: Write output and errors to a file
command1 | command2 :: Send output to the next command
command1 && command2 :: Run the second only if the first works
command1 || command2 :: Run the second only if the first fails
history | grep ssh :: Search earlier commands
Ctrl+R :: Search history while typing
!! :: Repeat the last command
export NAME=value :: Set an environment variable
alias ll='ls -lah' :: Create a shortcut
xargs -n1 -P4 command < list.txt :: Run a command for each line, four at a time
man command :: Read the manual
`;

export const VIM = `
## Start and quit
i :: Insert before the cursor
Esc :: Back to normal mode
:w :: Save
:q :: Quit
:wq :: Save and quit (also ZZ)
:q! :: Quit without saving (also ZQ)
:wa :: Save all files
:e file :: Open another file
:w !sudo tee % :: Save a file that needs root
## Move
h j k l :: Left, down, up, right
w :: Next word
b :: Previous word
e :: End of word
0 :: Start of line
^ :: First character that is not a space
$ :: End of line
gg :: Top of file
G :: End of file
42G :: Go to line 42 (also :42)
{ } :: Previous or next paragraph
% :: Matching bracket
f x :: Next "x" in the line (; repeats)
t x :: Just before the next "x"
Ctrl+d Ctrl+u :: Half a page down or up
Ctrl+f Ctrl+b :: One page down or up
H M L :: Top, middle, bottom of the screen
zz :: Center the current line
Ctrl+o Ctrl+i :: Older or newer position
## Insert
a :: Insert after the cursor
I :: Insert at the start of the line
A :: Insert at the end of the line
o :: New line below
O :: New line above
Ctrl+w :: Delete the word before the cursor (insert mode)
Ctrl+r " :: Paste in insert mode
## Edit
x :: Delete a character
r x :: Replace one character with "x"
dd :: Cut a line
dw :: Cut to the next word
D :: Cut to the end of the line
cc :: Replace the whole line
ciw :: Replace the word under the cursor
ci" :: Replace text inside quotes
ci( :: Replace text inside brackets
dit :: Delete text inside an HTML tag
J :: Join with the next line
~ :: Switch upper and lower case
gUiw :: Word in capitals
>> << :: Indent or outdent a line
== :: Fix indentation of a line
. :: Repeat the last change
u :: Undo
Ctrl+r :: Redo
Ctrl+a Ctrl+x :: Increase or decrease a number
## Copy and paste
yy :: Copy a line
yiw :: Copy a word
p :: Paste after
P :: Paste before
"+y :: Copy to the system clipboard
"+p :: Paste from the system clipboard
"0p :: Paste the last copied text, not deleted text
:reg :: Show registers
## Visual mode
v :: Select characters
V :: Select lines
Ctrl+v :: Select a block
gv :: Select the same text again
o :: Jump to the other end of the selection
Ctrl+v, I, text, Esc :: Insert text on several lines
## Search and replace
/text :: Search forward
?text :: Search backward
n N :: Next or previous match
* :: Search the word under the cursor
:noh :: Hide search highlighting
:%s/old/new/g :: Replace everywhere
:%s/old/new/gc :: Replace and ask each time
:'<,'>s/old/new/g :: Replace in the selection
:g/text/d :: Delete all lines with "text"
:v/text/d :: Keep only lines with "text"
## Windows, tabs and buffers
:sp file :: Split horizontally
:vs file :: Split vertically
Ctrl+w w :: Next window
Ctrl+w h/j/k/l :: Window left, below, above, right
Ctrl+w = :: Make windows equal
Ctrl+w q :: Close a window
:tabnew file :: Open in a new tab
gt gT :: Next or previous tab
:ls :: List open files
:b name :: Switch to an open file
:bd :: Close a file
## Marks and macros
ma :: Set mark "a"
'a :: Go to the line of mark "a"
qa :: Record macro "a" (q stops)
@a :: Play macro "a"
@@ :: Play the last macro again
10@a :: Play macro "a" ten times
## Settings
:set number :: Show line numbers
:set relativenumber :: Show relative line numbers
:set paste :: Paste without automatic indent
:set tabstop=2 shiftwidth=2 expandtab :: Use two spaces
:set wrap! :: Toggle line wrap
:syntax on :: Colors for code
:help topic :: Open help
`;

export const SQL = `
## Read data
SELECT * FROM users; :: All columns and rows
SELECT name, email FROM users WHERE active = true; :: Chosen columns with a condition
SELECT DISTINCT country FROM users; :: Unique values
SELECT * FROM users ORDER BY created_at DESC; :: Sort, newest first
SELECT * FROM users ORDER BY id LIMIT 10 OFFSET 20; :: Page 3 with 10 rows (PostgreSQL, MySQL, SQLite)
SELECT * FROM users ORDER BY id OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY; :: The same in SQL Server, Oracle and PostgreSQL
SELECT price * 1.2 AS gross FROM items; :: Calculated column
## Filter
WHERE age BETWEEN 18 AND 30 :: Range, both ends included
WHERE country IN ('IN', 'US') :: One of several values
WHERE name LIKE 'A%' :: Starts with A
WHERE name LIKE '%son' :: Ends with "son"
WHERE phone IS NULL :: Empty value; "= NULL" never works
WHERE a = 1 AND (b = 2 OR c = 3) :: Combine conditions with brackets
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id) :: Rows without a related row
## Join tables
SELECT * FROM users u JOIN orders o ON o.user_id = u.id; :: Only rows that match in both tables
SELECT * FROM users u LEFT JOIN orders o ON o.user_id = u.id; :: All users, with orders if there are any
SELECT * FROM a FULL OUTER JOIN b ON a.id = b.id; :: Everything from both tables (not in MySQL)
SELECT * FROM a CROSS JOIN b; :: Every combination
SELECT e.name, m.name FROM staff e LEFT JOIN staff m ON m.id = e.manager_id; :: Join a table with itself
## Group and count
SELECT COUNT(*) FROM users; :: Number of rows
SELECT country, COUNT(*) FROM users GROUP BY country; :: Count per group
SELECT country, COUNT(*) FROM users GROUP BY country HAVING COUNT(*) > 10; :: Filter groups
SELECT SUM(total), AVG(total), MIN(total), MAX(total) FROM orders; :: Totals and averages
SELECT COUNT(DISTINCT user_id) FROM orders; :: Count unique values
SELECT SUM(CASE WHEN paid THEN total ELSE 0 END) FROM orders; :: Total of some rows only
## Change data
INSERT INTO users (name, email) VALUES ('Asha', 'asha@example.com'); :: Add a row
INSERT INTO archive SELECT * FROM users WHERE active = false; :: Copy rows
UPDATE users SET active = false WHERE id = 5; :: Change rows; without WHERE it changes all
DELETE FROM users WHERE id = 5; :: Delete rows; without WHERE it deletes all
INSERT INTO t (id, n) VALUES (1, 5) ON CONFLICT (id) DO UPDATE SET n = EXCLUDED.n; :: Insert or update (PostgreSQL, SQLite)
INSERT INTO t (id, n) VALUES (1, 5) ON DUPLICATE KEY UPDATE n = 5; :: Insert or update (MySQL)
TRUNCATE TABLE logs; :: Empty a table quickly (not in SQLite)
## Tables
CREATE TABLE users (id INT PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(255) UNIQUE); :: Create a table
ALTER TABLE users ADD COLUMN phone VARCHAR(20); :: Add a column
ALTER TABLE users DROP COLUMN phone; :: Remove a column
ALTER TABLE orders ADD FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE; :: Link tables
CREATE INDEX idx_orders_user ON orders (user_id); :: Speed up lookups
CREATE VIEW active_users AS SELECT * FROM users WHERE active = true; :: Save a query as a view
DROP TABLE IF EXISTS temp; :: Delete a table
## Subqueries and CTEs
WITH big AS (SELECT * FROM orders WHERE total > 1000) SELECT * FROM big; :: Name a query step
SELECT * FROM items WHERE price > (SELECT AVG(price) FROM items); :: Compare with a calculated value
SELECT id FROM a UNION SELECT id FROM b; :: Combine and remove duplicates
SELECT id FROM a UNION ALL SELECT id FROM b; :: Combine and keep duplicates (faster)
WITH RECURSIVE t(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM t WHERE n < 10) SELECT n FROM t; :: Numbers 1 to 10 (SQL Server and Oracle: without RECURSIVE)
## Window functions
ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at DESC) :: Number the rows per user
RANK() OVER (ORDER BY score DESC) :: Rank with gaps after ties
DENSE_RANK() OVER (ORDER BY score DESC) :: Rank without gaps
SUM(total) OVER (ORDER BY day) :: Running total
LAG(total) OVER (ORDER BY day) :: Value of the previous row
AVG(total) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) :: Seven-row moving average
## Useful functions
COALESCE(phone, 'none') :: First value that is not NULL
NULLIF(a, 0) :: NULL when a is 0, avoids division by zero
CAST('42' AS INTEGER) :: Convert a type (MySQL: AS SIGNED)
UPPER(name), LOWER(name), TRIM(name) :: Change text
ROUND(price, 2) :: Round to two decimals
CURRENT_DATE, CURRENT_TIMESTAMP :: Today, now
EXTRACT(YEAR FROM created_at) :: Part of a date (not in SQLite and SQL Server)
## Transactions and speed
BEGIN; UPDATE a SET n = n - 1; UPDATE b SET n = n + 1; COMMIT; :: Both changes or none
ROLLBACK; :: Undo an open transaction
EXPLAIN SELECT * FROM orders WHERE user_id = 5; :: Show how the query runs
EXPLAIN ANALYZE SELECT * FROM orders; :: Run it and show real times (PostgreSQL, MySQL 8)
`;

export const REGEX = `
## Characters
. :: Any character except a line break
\\d :: Digit 0–9
\\D :: Not a digit
\\w :: Letter, digit or underscore
\\W :: Not a letter, digit or underscore
\\s :: Space, tab or line break
\\S :: Not white space
\\t :: Tab
\\n :: Line break
\\. :: A real dot; the backslash removes the special meaning
[abc] :: One of a, b or c
[^abc] :: Any character except a, b and c
[a-z0-9] :: A range of characters
\\u00e9 :: Character by Unicode number
\\p{L} :: Any letter in any language (needs the u flag in JavaScript)
\\p{Emoji} :: Emoji characters, but also digits, # and * (u flag)
## Position
^ :: Start of the text, or of a line with the m flag
$ :: End of the text, or of a line with the m flag
\\b :: Word boundary
\\B :: Not a word boundary
## How many
a* :: Zero or more
a+ :: One or more
a? :: Zero or one
a{3} :: Exactly three
a{2,} :: Two or more
a{2,5} :: Two to five
a+? :: As few as possible (lazy)
## Groups
(abc) :: Group and remember the match
(?:abc) :: Group without remembering
(?<year>\\d{4}) :: Named group
a|b :: a or b
\\1 :: The same text as group 1
\\k<year> :: The same text as the named group
$1 :: Group 1 in a replacement (JavaScript)
$<year> :: Named group in a replacement (JavaScript)
$& :: The whole match in a replacement (JavaScript)
## Look around
a(?=b) :: a only if b follows
a(?!b) :: a only if b does not follow
(?<=b)a :: a only if b is before it
(?<!b)a :: a only if b is not before it
## Flags
g :: Find all matches
i :: Ignore upper and lower case
m :: ^ and $ also match at line breaks
s :: The dot also matches line breaks
u :: Full Unicode support
y :: Match only at lastIndex (sticky)
v :: Unicode sets, newer than u
d :: Report the position of each group
## Ready to use
^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$ :: Simple email check
^https?:\\/\\/\\S+$ :: Web address
^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$ :: Date as YYYY-MM-DD
^([01]\\d|2[0-3]):[0-5]\\d$ :: Time as HH:MM, 24 hours
^#(?:[0-9a-fA-F]{3}){1,2}$ :: Hex color
^(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)(?:\\.(?!$)|$)){4}$ :: IPv4 address
^[6-9]\\d{9}$ :: Indian mobile number without country code
^[1-9]\\d{5}$ :: Indian PIN code
^\\d{5}(-\\d{4})?$ :: US ZIP code
^[a-z0-9]+(?:-[a-z0-9]+)*$ :: URL slug
^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$ :: At least 8 characters with small and capital letters and a digit
\\s+$ :: Spaces at the end
\\b(\\w+)\\s+\\1\\b :: Repeated word
<[^>]+> :: HTML tag (use a parser for real HTML)
(?<=\\d)(?=(\\d{3})+$) :: Positions for thousands separators
`;

export const DOCKER = `
## Run containers
docker run -it --rm ubuntu bash :: Start a temporary container with a shell
docker run -d --name web -p 8080:80 nginx :: Run in the background, host port 8080 to container port 80
docker run -e NODE_ENV=production app :: Set an environment variable
docker run --env-file .env app :: Load variables from a file
docker run -v data:/var/lib/data app :: Use a named volume
docker run --mount type=bind,src="$(pwd)",dst=/app app :: Use the current folder in the container
docker run --restart unless-stopped app :: Start again after a crash or reboot
docker run --memory 512m --cpus 1 app :: Limit memory and processor
docker run --user 1000:1000 app :: Run without root
## Manage containers
docker ps :: Running containers
docker ps -a :: All containers
docker stop web :: Stop
docker start web :: Start again
docker restart web :: Restart
docker rm -f web :: Stop and delete
docker rename web old-web :: Rename
docker update --restart always web :: Change limits or restart policy
## Look inside
docker logs -f --tail 100 web :: Follow the last 100 log lines
docker exec -it web sh :: Open a shell in a running container
docker inspect web :: All settings as JSON
docker stats :: Live memory and processor use
docker top web :: Processes in the container
docker port web :: Published ports
docker cp web:/etc/nginx/nginx.conf . :: Copy a file out
docker diff web :: Files changed since the start
## Images
docker build -t app:1.0 . :: Build from the Dockerfile here
docker build --no-cache -t app . :: Build without the cache
docker build --target build -t app:build . :: Build one stage
docker buildx build --platform linux/amd64,linux/arm64 -t me/app --push . :: Build for several processor types
docker images :: List images
docker pull nginx:alpine :: Download an image
docker tag app:1.0 registry.example.com/app:1.0 :: Add a name
docker push registry.example.com/app:1.0 :: Upload
docker login registry.example.com :: Log in to a registry
docker rmi app:1.0 :: Delete an image
docker history app:1.0 :: Layers and their sizes
docker save app:1.0 | gzip > app.tar.gz :: Export to a file
docker load -i app.tar.gz :: Import from a file
## Volumes and networks
docker volume create data :: Create a volume
docker volume ls :: List volumes
docker volume rm data :: Delete a volume and its data
docker network create backend :: Create a network
docker network ls :: List networks
docker network connect backend web :: Add a container to a network
## Compose
docker compose up -d :: Start everything in the background
docker compose up -d --build :: Rebuild images and start
docker compose down :: Stop and remove containers
docker compose down -v :: Also delete the volumes (data!)
docker compose logs -f web :: Follow one service
docker compose exec web sh :: Shell in a service
docker compose ps :: State of the services
docker compose pull :: Download newer images
docker compose config :: Check and print the final file
## Dockerfile
FROM node:24-alpine :: Base image
WORKDIR /app :: Working folder
COPY package*.json ./ :: Copy files
RUN npm ci :: Run a command while building
ENV NODE_ENV=production :: Variable in the container
ARG VERSION=dev :: Variable for the build only
EXPOSE 3000 :: Document the port
USER node :: Switch to a user without root rights
HEALTHCHECK CMD wget -qO- http://localhost:3000/health || exit 1 :: Check that it works
CMD ["node", "server.js"] :: Command that starts the app
ENTRYPOINT ["/entrypoint.sh"] :: Fixed start command; CMD becomes its arguments
COPY --from=build /app/dist ./dist :: Copy from an earlier stage
## Clean up
docker system df :: Space used
docker system prune :: Remove stopped containers, unused networks, dangling images and build cache
docker system prune -a --volumes :: Also remove all unused images and anonymous volumes
docker image prune -a :: Remove unused images
docker builder prune :: Clear the build cache
`;

export const HTML_TAGS = `
## Document
<html> :: Root of the page; set the lang attribute
<head> :: Information about the page, not shown
<title> :: Title in the tab and in search results
<meta> :: Charset, viewport, description. No closing tag
<link> :: Stylesheets, icons, preloads, canonical. No closing tag
<style> :: CSS in the page
<script> :: JavaScript; use defer or type="module"
<noscript> :: Shown when JavaScript is off
<base> :: Base address for relative links. No closing tag
<body> :: Visible content
## Page structure
<header> :: Introduction of a page or section
<nav> :: Main groups of links
<main> :: Main content, once per page
<section> :: Thematic part, normally with a heading
<article> :: Content that makes sense by itself, such as a post
<aside> :: Related content, such as a sidebar
<footer> :: End of a page or section
<h1> to <h6> :: Headings; do not skip levels
<hgroup> :: Heading together with a subtitle
<search> :: Search or filter controls
<address> :: Contact details
<div> :: Block without meaning
## Text blocks
<p> :: Paragraph
<ul> :: List with bullets
<ol> :: Numbered list; start and reversed are possible
<li> :: List item
<dl> :: List of terms and descriptions
<dt> :: Term
<dd> :: Description
<blockquote> :: Long quotation; cite holds the source
<pre> :: Text with its spaces and line breaks
<hr> :: Change of topic. No closing tag
<figure> :: Image, code or quote with a caption
<figcaption> :: Caption of a figure
<menu> :: List of commands
## Text in a line
<a> :: Link; needs href
<strong> :: Important text, bold
<em> :: Stressed text, italic
<b> :: Bold without extra importance
<i> :: Different voice or term, italic
<u> :: Non-textual annotation, underlined
<s> :: No longer correct
<small> :: Side comments, small print
<mark> :: Highlighted text
<code> :: Computer code
<kbd> :: Keyboard input
<samp> :: Program output
<var> :: Variable
<sub> :: Below the line, H₂O
<sup> :: Above the line, x²
<abbr> :: Abbreviation; title holds the long form
<cite> :: Title of a work
<q> :: Short quotation
<dfn> :: Term being defined
<time> :: Date or time; datetime for machines
<data> :: Value for machines
<del> :: Deleted text
<ins> :: Inserted text
<br> :: Line break. No closing tag
<wbr> :: Possible line break. No closing tag
<span> :: Inline text without meaning
<bdi> :: Text with unknown direction
<bdo> :: Force the text direction
<ruby> :: Text with pronunciation above; uses <rt> and <rp>
## Media
<img> :: Image; needs alt, width and height. No closing tag
<picture> :: Several image formats or crops
<source> :: File for picture, audio or video. No closing tag
<audio> :: Sound; add controls
<video> :: Video; add controls
<track> :: Captions or subtitles. No closing tag
<iframe> :: Another page inside the page; add title
<embed> :: External content, rarely needed. No closing tag
<object> :: External content with a fallback
<svg> :: Vector graphics
<canvas> :: Drawing area for JavaScript
<map> :: Image map
<area> :: Clickable part of an image map. No closing tag
## Tables
<table> :: Table of data
<caption> :: Title of the table
<thead> :: Header rows
<tbody> :: Main rows
<tfoot> :: Summary rows
<tr> :: Row
<th> :: Header cell; add scope
<td> :: Cell; colspan and rowspan are possible
<colgroup> :: Group of columns
<col> :: One column in a group. No closing tag
## Forms
<form> :: Form; action and method
<label> :: Name of a field; connect it with for
<input> :: Field; more than 20 types. No closing tag
<textarea> :: Text on several lines
<select> :: Drop-down list
<option> :: Choice in a list
<optgroup> :: Group of choices
<datalist> :: Suggestions for an input
<button> :: Button; type="button" does not submit
<fieldset> :: Group of fields
<legend> :: Title of the group
<output> :: Result of a calculation
<progress> :: Progress of a task
<meter> :: Value in a known range
## Interactive and components
<details> :: Content that opens and closes
<summary> :: Visible title of details
<dialog> :: Dialog window; showModal() opens it
<template> :: HTML for later use by scripts
<slot> :: Place for content in a web component
## Outdated
<center> :: Use CSS text-align
<font> :: Use CSS font properties
<marquee> :: Use CSS animation, or nothing
<strike> :: Use s or del
<big> :: Use CSS font-size
<tt> :: Use code, kbd or samp
<acronym> :: Use abbr
<frame> :: Use iframe or CSS layout
`;

export const CSS_UNITS = `
## Absolute lengths
px :: Pixel, 1/96 inch. Borders and small fixed details
pt :: Point, 1/72 inch = 1.333px. Print
pc :: Pica, 12pt = 16px. Print
in :: Inch, 96px
cm :: Centimeter, about 37.8px
mm :: Millimeter, about 3.78px
Q :: Quarter of a millimeter, about 0.945px
## Font-relative
rem :: Font size of the html element, 16px by default. Good for type and spacing
em :: Font size of the element; for font-size, of its parent. Spacing that grows with the text
ch :: Width of the "0". max-width: 65ch gives readable lines
ex :: Height of a small x
cap :: Height of capital letters
ic :: Width of the character 水, for East Asian text
lh :: Line height of the element
rlh :: Line height of the html element
rex / rch / rcap / ric :: Like ex, ch, cap and ic, but measured on the html element
## Viewport
vw :: 1% of the viewport width
vh :: 1% of the viewport height; on phones measured without the browser bars
vmin :: 1% of the smaller side
vmax :: 1% of the larger side
vi :: 1% of the viewport in text direction
vb :: 1% of the viewport across the text direction
svh / svw :: Small viewport, with the browser bars visible
lvh / lvw :: Large viewport, with the browser bars hidden
dvh / dvw :: Dynamic viewport, changes as the bars move. height: 100dvh fills the screen
svi, svb, svmin, svmax :: The small viewport also exists for vi, vb, vmin and vmax; the same with lv… and dv…
## Container
cqw :: 1% of the width of the query container
cqh :: 1% of the height of the query container
cqi :: 1% of the container in text direction
cqb :: 1% of the container across the text direction
cqmin / cqmax :: Smaller or larger of cqi and cqb
## Percent, numbers and grid
% :: Relative to the parent; padding and margin use the width of the container
fr :: Share of the free space in a grid
number :: Without unit, for line-height, opacity, flex and z-index
integer :: Whole number, for z-index and order
auto :: Let the browser calculate
min-content :: As narrow as the longest word
max-content :: As wide as the content without wrapping
fit-content :: Content width, up to the space available
stretch :: Fill the available space
## Functions
calc(100% - 2rem) :: Mix units
min(100%, 60rem) :: Smaller value
max(1rem, 2vw) :: Larger value
clamp(1rem, 2.5vw, 2rem) :: Minimum, preferred, maximum. Fluid font sizes
minmax(200px, 1fr) :: Size range for grid tracks
round(1.7rem, 1px) :: Round to a step
var(--gap) :: Custom property
env(safe-area-inset-top) :: Space for a phone notch
## Angle
deg :: Degrees, 360 in a circle
turn :: Full circles, 0.5turn = 180deg
rad :: Radians, 2π in a circle
grad :: Gradians, 400 in a circle
## Time
s :: Seconds
ms :: Milliseconds, 1000ms = 1s
## Frequency
Hz / kHz :: Defined in CSS, but no browser property uses them
## Resolution
dpi :: Dots per inch
dpcm :: Dots per centimeter
dppx / x :: Dots per px; 2x is a high-density screen, 96dpi = 1dppx
## Colors
#rrggbb :: Hex color; #rrggbbaa adds transparency
rgb(255 99 71 / 50%) :: Red, green, blue and transparency
hsl(210 80% 50%) :: Hue, saturation, lightness
oklch(0.7 0.15 250) :: Lightness, chroma, hue; even steps for the eye
color-mix(in oklab, red 40%, white) :: Mix two colors
currentColor :: Text color of the element
`;
