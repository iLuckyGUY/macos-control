#!/bin/bash

docker pull iluckyguy/macos-control:latest

killall "Claude" 2>/dev/null && open -a "Claude"

echo "Updated to latest macos-control MCP server!"
