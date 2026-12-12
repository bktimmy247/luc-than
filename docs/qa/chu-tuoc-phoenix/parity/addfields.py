import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(HERE, 'live-dump.json'), encoding='utf-8'))
d['f'] = 165
d['amt'] = 0.953
json.dump(d, open(os.path.join(HERE, 'live-dump2.json'), 'w'))
print('ok')
