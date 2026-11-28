#!/bin/sh
# End-to-end smoke test against a throwaway Postgres (port 54329, data in /tmp)
export PATH=/Applications/Postgres.app/Contents/Versions/latest/bin:$PATH
D=/tmp/sgh_pg
rm -rf $D
initdb -D $D -U postgres --auth=trust >/dev/null || exit 1
pg_ctl -D $D -o "-p 54329 -k /tmp" -l /tmp/sgh_pg.log -w start >/dev/null || exit 1
createdb -h localhost -p 54329 -U postgres simulationsgh_test || exit 1

cd /Users/z/Desktop/simulationsgh/backend
export DATABASE_URL="postgresql://postgres@localhost:54329/simulationsgh_test?schema=public"
export JWT_SECRET=testsecret PORT=5055 CLIENT_ORIGIN=http://localhost:3000 ADMIN_EMAIL=admin@simulationsgh.com ADMIN_PASSWORD=ChangeMe123!
npx prisma migrate dev --name init --skip-generate 2>&1 | tail -4
node prisma/seed.js || exit 1
node src/server.js >/tmp/sgh_api.log 2>&1 &
API=$!
sleep 3
B=http://localhost:5055/api
j() { node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{const o=JSON.parse(s);console.log($1)}catch(e){console.log('ERR',s.slice(0,200))}})"; }

echo "--- no token (must be 401)"; curl -s -o /dev/null -w "%{http_code}\n" $B/simulations
ST=$(curl -s -X POST $B/auth/signup -H 'Content-Type: application/json' -d '{"name":"Test Student","email":"stu@test.com","password":"password123"}' | j 'o.token')
echo "--- student list"; curl -s $B/simulations -H "Authorization: Bearer $ST" | j 'o.simulations.map(s=>s.title+" | "+s.subject.name)'
SID=$(curl -s $B/simulations -H "Authorization: Bearer $ST" | j 'o.simulations[0].id')
echo "--- student view hides answers?"; curl -s $B/simulations/$SID -H "Authorization: Bearer $ST" | j 'JSON.stringify(o.simulation.content).includes("expectedValue")+" (expect false) modules="+o.simulation.content.modules.length+" questions="+o.simulation.content.questions.length'
echo "--- verify 40% (true), 4000 (false), 0.4 (true)"
for v in 40% 4000 0.4; do curl -s -X POST $B/simulations/$SID/verify -H "Authorization: Bearer $ST" -H 'Content-Type: application/json' -d "{\"questionId\":\"seed-ms-1\",\"subId\":\"ms_1_a\",\"targetId\":\"aqua_a_val_ms\",\"value\":\"$v\"}" | j "'$v => '+o.isCorrect"; done
echo "--- submit without ID (400)"; curl -s -o /dev/null -w "%{http_code}\n" -X POST $B/simulations/$SID/submit -H "Authorization: Bearer $ST" -H 'Content-Type: application/json' -d '{}'
echo "--- submit with ID"; curl -s -X POST $B/simulations/$SID/submit -H "Authorization: Bearer $ST" -H 'Content-Type: application/json' -d '{"studentName":"Test Student","studentId":"UG12345"}' | j 'o.run.status+" "+o.run.studentId'
echo "--- after submit answers revealed?"; curl -s $B/simulations/$SID -H "Authorization: Bearer $ST" | j 'o.solutionsUnlocked'
echo "--- student cannot open admin (403)"; curl -s -o /dev/null -w "%{http_code}\n" -X PUT $B/platform/settings -H "Authorization: Bearer $ST" -H 'Content-Type: application/json' -d '{"mode":"PAID"}'

AT=$(curl -s -X POST $B/auth/login -H 'Content-Type: application/json' -d '{"email":"admin@simulationsgh.com","password":"ChangeMe123!"}' | j 'o.token')
echo "--- admin sees submission with Student ID"; curl -s $B/simulations/$SID/runs -H "Authorization: Bearer $AT" | j 'o.runs.map(r=>r.studentId+" | "+r.studentName+" | auto "+r.autoCorrect+"/"+r.autoTotal)'
echo "--- admin switches to PAID; new student blocked unless free sim"
curl -s -X PUT $B/platform/settings -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d '{"mode":"PAID"}' | j 'o.settings.mode'
ST2=$(curl -s -X POST $B/auth/signup -H 'Content-Type: application/json' -d '{"name":"S2","email":"s2@test.com","password":"password123"}' | j 'o.token')
curl -s -o /dev/null -w "free-flagged sim as new student: %{http_code}\n" $B/simulations/$SID -H "Authorization: Bearer $ST2"
curl -s -X PUT $B/simulations/$SID -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d '{"isFree":false}' >/dev/null
curl -s -o /dev/null -w "paid sim as unsubscribed student (402 expected): %{http_code}\n" $B/simulations/$SID -H "Authorization: Bearer $ST2"
echo "--- creator signup pending -> cannot create (403)"
CT=$(curl -s -X POST $B/auth/signup -H 'Content-Type: application/json' -d '{"name":"Lect","email":"lect@test.com","password":"password123","wantsToCreate":true}' | j 'o.token')
curl -s -o /dev/null -w "%{http_code}\n" -X POST $B/simulations -H "Authorization: Bearer $CT" -H 'Content-Type: application/json' -d '{"title":"x","subjectId":"x"}'

kill $API 2>/dev/null
pg_ctl -D $D -m fast stop >/dev/null
rm -rf $D
echo DONE
